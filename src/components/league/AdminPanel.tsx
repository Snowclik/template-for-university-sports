import { useEffect, useMemo, useState, type SyntheticEvent } from "react";
import { useUser } from "@clerk/react";
import {
  Calendar,
  Check,
  CheckCircle2,
  HelpCircle,
  KeyRound,
  Layers,
  LayoutGrid,
  Lock,
  Minus,
  Plus,
  Save,
  Search,
  ShieldCheck,
  Trash2,
  Trophy,
  UserCheck,
  X,
} from "lucide-react";
import { ClerkShell, hasClerkConfigured } from "@/components/auth/ClerkShell";
import {
  cleanTeamName,
  getTeamLogo,
  TEAMS,
  type LeagueMatch,
  type StandingRow,
  type UpcomingMatch,
} from "@/data/seedData";
import {
  canUserAccessDashboard,
  hasAreaAccess,
  isSuperAdmin,
  SUPER_ADMIN_EMAIL,
} from "@/lib/authAdmin";
import { calculateTeamChances } from "@/lib/chancesCalculator";
import { LeagueProvider, useLeague } from "@/lib/LeagueProvider";
import { getPanamaTodayISO } from "@/lib/panamaTime";
import { DateTimePicker } from "@/components/ui/DateTimePicker";

type SectionId = "resumen" | "resultados" | "cartelera" | "tablas" | "accesos";

const COMBO_1_TEAMS = TEAMS.filter((t) => t.combo === "Combo 1");
const COMBO_2_TEAMS = TEAMS.filter((t) => t.combo === "Combo 2");

const ASSIGNABLE_AREAS = [
  { id: "resumen", label: "Resumen General" },
  { id: "resultados", label: "Marcadores y Resultados" },
  { id: "cartelera", label: "Cartelera y En Vivo" },
  { id: "tablas", label: "Tablas de Posiciones" },
];

const ROLE_PRESETS = [
  { id: "editor_resultados", name: "Editor de Resultados", areas: ["resumen", "resultados"] },
  { id: "coordinador_cartelera", name: "Coordinador de Cartelera", areas: ["resumen", "cartelera"] },
  {
    id: "comisionado_liga",
    name: "Comisionado de Liga",
    areas: ["resumen", "resultados", "cartelera", "tablas"],
  },
  { id: "custom", name: "Personalizado", areas: [] as string[] },
];

function GroupedTeamSelect({
  value,
  onChange,
  ariaLabel,
  className = "",
}: {
  value: string;
  onChange: (val: string) => void;
  ariaLabel: string;
  className?: string;
}) {
  return (
    <select
      aria-label={ariaLabel}
      value={cleanTeamName(value)}
      onChange={(e) => onChange(e.target.value)}
      className={`px-3 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-display font-bold text-neutral-900 focus:border-primary-500 outline-none ${className}`}
    >
      <optgroup label="── Combo 1 ──">
        {COMBO_1_TEAMS.map((t) => (
          <option key={t.name} value={t.name}>
            {t.name}
          </option>
        ))}
      </optgroup>
      <optgroup label="── Combo 2 ──">
        {COMBO_2_TEAMS.map((t) => (
          <option key={t.name} value={t.name}>
            {t.name}
          </option>
        ))}
      </optgroup>
    </select>
  );
}

function AdminPanelContent() {
  const { user } = useUser();
  const {
    snapshot,
    upsertMatch,
    saveMatchesBatch,
    saveUpcomingMatches,
    saveCollaborator,
    deleteCollaborator,
  } = useLeague();

  const collaborators = snapshot.collaborators || [];
  const isSuper = isSuperAdmin(user);

  const navItems = useMemo(
    () =>
      [
        { id: "resumen" as const, label: "Resumen General", icon: LayoutGrid },
        {
          id: "resultados" as const,
          label: "Marcadores y Resultados",
          icon: Calendar,
          badge: String(snapshot.matches.length),
        },
        {
          id: "cartelera" as const,
          label: "Cartelera de Partidos",
          icon: Layers,
          badge: String(snapshot.upcomingMatches.length),
        },
        {
          id: "tablas" as const,
          label: "Tablas de Posiciones",
          icon: Trophy,
          badge: `${snapshot.teams.length} eq.`,
        },
        {
          id: "accesos" as const,
          label: "Accesos y Roles",
          icon: KeyRound,
          superOnly: true,
        },
      ].filter((item) => (item.superOnly ? isSuper : hasAreaAccess(user, item.id, collaborators))),
    [snapshot.matches.length, snapshot.upcomingMatches.length, snapshot.teams.length, isSuper, user, collaborators],
  );

  const [section, setSection] = useState<SectionId>("cartelera");
  const [toast, setToast] = useState<string>("");
  const [busy, setBusy] = useState<boolean>(false);

  useEffect(() => {
    if (navItems.length > 0 && !navItems.some((n) => n.id === section)) {
      setSection(navItems[0].id);
    }
  }, [navItems, section]);

  const notify = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(""), 3500);
  };

  // =========================================================================
  // ESTADO BORRADOR: MARCADORES Y RESULTADOS (EDICIÓN INLINE + BARRA GUARDAR)
  // =========================================================================
  const [draftMatches, setDraftMatches] = useState<LeagueMatch[]>(snapshot.matches);
  useEffect(() => {
    setDraftMatches(snapshot.matches);
  }, [snapshot.matches]);

  const hasMatchesChanges = useMemo(
    () => JSON.stringify(draftMatches) !== JSON.stringify(snapshot.matches),
    [draftMatches, snapshot.matches],
  );

  const availableWeeks = useMemo(() => {
    const set = new Set<string>();
    draftMatches.forEach((m) => {
      if (m.semana) set.add(String(m.semana));
    });
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [draftMatches]);

  const latestWeek = availableWeeks[availableWeeks.length - 1] || "7";
  const [selectedWeek, setSelectedWeek] = useState<string>(latestWeek);
  const [hasPickedWeek, setHasPickedWeek] = useState(false);
  const [resultSearch, setResultSearch] = useState("");
  const [showNewResultForm, setShowNewResultForm] = useState(false);

  useEffect(() => {
    if (!hasPickedWeek && latestWeek) {
      setSelectedWeek(latestWeek);
    }
  }, [latestWeek, hasPickedWeek]);

  const [newResWeek, setNewResWeek] = useState(latestWeek);
  const [newResHome, setNewResHome] = useState(COMBO_1_TEAMS[0]?.name || "DINASTY F. C.");
  const [newResAway, setNewResAway] = useState(COMBO_1_TEAMS[1]?.name || "NEWELL'S F. C.");
  const [newResGh, setNewResGh] = useState("0");
  const [newResGa, setNewResGa] = useState("0");
  const [newResForfait, setNewResForfait] = useState(false);

  const filteredDraftMatches = useMemo(() => {
    const q = resultSearch.trim().toLowerCase();
    return draftMatches
      .filter((m) => (selectedWeek === "all" ? true : String(m.semana) === selectedWeek))
      .filter((m) => {
        if (!q) return true;
        return (
          m.home.toLowerCase().includes(q) ||
          m.away.toLowerCase().includes(q) ||
          String(m.semana).includes(q)
        );
      })
      .sort((a, b) => Number(b.semana) - Number(a.semana) || b.id - a.id);
  }, [draftMatches, selectedWeek, resultSearch]);

  const updateDraftMatch = (id: number, patch: Partial<LeagueMatch>) => {
    setDraftMatches((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const next = { ...m, ...patch };
        if (patch.home) {
          next.home = cleanTeamName(patch.home);
          next.homeLogo = getTeamLogo(next.home);
        }
        if (patch.away) {
          next.away = cleanTeamName(patch.away);
          next.awayLogo = getTeamLogo(next.away);
        }
        return next;
      }),
    );
  };

  const handleCreateDraftResult = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (newResHome === newResAway) {
      notify("Elige dos equipos distintos.");
      return;
    }
    const maxId = draftMatches.reduce((max, m) => Math.max(max, m.id), 0);
    const created: LeagueMatch = {
      id: maxId + 1,
      semana: newResWeek,
      home: cleanTeamName(newResHome),
      away: cleanTeamName(newResAway),
      gh: Number(newResGh || 0),
      ga: Number(newResGa || 0),
      combo: "Combo 1",
      homeLogo: getTeamLogo(newResHome),
      awayLogo: getTeamLogo(newResAway),
      estado: newResForfait ? "Forfait" : "Finalizado",
      isForfait: newResForfait,
    };
    setDraftMatches((prev) => [...prev, created]);
    setSelectedWeek(newResWeek);
    setHasPickedWeek(true);
    setShowNewResultForm(false);
    notify('Partido añadido al borrador. Pulsa "Guardar cambios" para publicar.');
  };

  const handleSaveDraftMatches = async () => {
    setBusy(true);
    try {
      await saveMatchesBatch(draftMatches);
      notify("Marcadores guardados y tablas recalculadas en tiempo real.");
    } finally {
      setBusy(false);
    }
  };

  // =========================================================================
  // ESTADO BORRADOR: CARTELERA Y PARTIDOS EN VIVO (EDICIÓN INLINE)
  // =========================================================================
  const [draftUpcoming, setDraftUpcoming] = useState<UpcomingMatch[]>(snapshot.upcomingMatches);
  useEffect(() => {
    setDraftUpcoming(snapshot.upcomingMatches);
  }, [snapshot.upcomingMatches]);

  const hasUpcomingChanges = useMemo(
    () => JSON.stringify(draftUpcoming) !== JSON.stringify(snapshot.upcomingMatches),
    [draftUpcoming, snapshot.upcomingMatches],
  );

  const liveMatches = useMemo(
    () => draftUpcoming.filter((m) => m.status === "en_vivo"),
    [draftUpcoming],
  );
  const scheduledMatches = useMemo(
    () => draftUpcoming.filter((m) => m.status !== "en_vivo"),
    [draftUpcoming],
  );

  const [showNewUpcomingForm, setShowNewUpcomingForm] = useState(false);
  const [upHome, setUpHome] = useState(COMBO_1_TEAMS[0]?.name || "DINASTY F. C.");
  const [upAway, setUpAway] = useState(COMBO_1_TEAMS[1]?.name || "NEWELL'S F. C.");
  const [upDate, setUpDate] = useState(() => getPanamaTodayISO());
  const [upTime, setUpTime] = useState<string>("18:00");

  // Modal de Terminar / Indefinir un partido en vivo o programado
  const [finishModalMatch, setFinishModalMatch] = useState<UpcomingMatch | null>(null);
  const [finishModalMode, setFinishModalMode] = useState<"finish" | "indefinite">("finish");
  const [finishModalWeek, setFinishModalWeek] = useState(latestWeek);
  const [finishModalForfait, setFinishModalForfait] = useState(false);

  const updateDraftUpcoming = (id: string, patch: Partial<UpcomingMatch>) => {
    setDraftUpcoming((prev) => prev.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  };

  const handleDeltaLiveScore = (id: string, side: "gh" | "ga", delta: number) => {
    setDraftUpcoming((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        const curr = Number(m[side] ?? 0);
        return { ...m, [side]: Math.max(0, curr + delta) };
      }),
    );
  };

  const handleAddUpcomingDraft = (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (upHome === upAway) {
      notify("Elige dos equipos distintos.");
      return;
    }
    const created: UpcomingMatch = {
      id: `up-${Date.now()}`,
      home: cleanTeamName(upHome),
      away: cleanTeamName(upAway),
      date: upDate,
      time: upTime,
      status: "proximo",
      importance: "Partido Oficial",
      gh: 0,
      ga: 0,
      isForfait: false,
    };
    setDraftUpcoming((prev) => [...prev, created]);
    setShowNewUpcomingForm(false);
    notify('Partido añadido a la cartelera. Pulsa "Publicar Cambios".');
  };

  const handlePublishUpcoming = async () => {
    setBusy(true);
    try {
      await saveUpcomingMatches(draftUpcoming);
      notify("Cartelera y marcadores en vivo publicados al instante.");
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmFinishModal = async () => {
    if (!finishModalMatch) return;
    setBusy(true);
    try {
      const m = finishModalMatch;
      if (finishModalMode === "finish") {
        await upsertMatch({
          semana: finishModalWeek || latestWeek,
          home: m.home,
          away: m.away,
          gh: Number(m.gh ?? 0),
          ga: Number(m.ga ?? 0),
          isForfait: Boolean(m.isForfait || finishModalForfait),
          estado: m.isForfait || finishModalForfait ? "Forfait" : "Finalizado",
        });
      } else {
        await upsertMatch({
          semana: finishModalWeek || latestWeek,
          home: m.home,
          away: m.away,
          gh: null,
          ga: null,
          isForfait: false,
          estado: "Indefinido",
        });
      }
      const nextUpcoming = draftUpcoming.filter((item) => item.id !== m.id);
      setDraftUpcoming(nextUpcoming);
      await saveUpcomingMatches(nextUpcoming);
      setFinishModalMatch(null);
      notify(
        finishModalMode === "finish"
          ? `Partido finalizado y sumado a la Jornada ${finishModalWeek}.`
          : `Partido movido como Indefinido a la Jornada ${finishModalWeek} (no afecta tabla).`,
      );
    } finally {
      setBusy(false);
    }
  };

  // =========================================================================
  // ESTADO: ACCESOS Y ROLES (EXCLUSIVO EL SUPREMO)
  // =========================================================================
  const [collabEmail, setCollabEmail] = useState("");
  const [collabName, setCollabName] = useState("");
  const [collabRole, setCollabRole] = useState("editor_resultados");
  const [collabAreas, setCollabAreas] = useState<string[]>(["resumen", "resultados"]);

  const handleSelectRolePreset = (roleId: string) => {
    setCollabRole(roleId);
    const preset = ROLE_PRESETS.find((r) => r.id === roleId);
    if (preset && preset.id !== "custom") {
      setCollabAreas(preset.areas);
    }
  };

  const handleToggleCollabArea = (areaId: string) => {
    setCollabRole("custom");
    setCollabAreas((prev) =>
      prev.includes(areaId) ? prev.filter((a) => a !== areaId) : [...prev, areaId],
    );
  };

  const handleSaveCollaborator = async (e: SyntheticEvent<HTMLFormElement>) => {
    e.preventDefault();
    const clean = collabEmail.trim().toLowerCase();
    if (!clean.includes("@") || clean === SUPER_ADMIN_EMAIL) {
      notify("Ingresa un correo válido distinto al del Propietario Supremo.");
      return;
    }
    if (collabAreas.length === 0) {
      notify("Selecciona al menos una sección.");
      return;
    }
    setBusy(true);
    try {
      await saveCollaborator({
        email: clean,
        name: collabName.trim(),
        role: collabRole,
        permissions: collabAreas,
      });
      setCollabEmail("");
      setCollabName("");
      notify(`Acceso otorgado a ${clean}.`);
    } finally {
      setBusy(false);
    }
  };

  const renderQuickTable = (title: string, rows: StandingRow[]) => (
    <div className="rounded-3xl border border-neutral-200 bg-white overflow-hidden">
      <div className="px-6 py-4 border-b border-neutral-100 flex items-center justify-between">
        <h3 className="font-display font-bold text-xl text-neutral-900">{title}</h3>
        <span className="font-mono text-xs text-neutral-500">{rows.length} equipos</span>
      </div>
      <div className="divide-y divide-neutral-100">
        {rows.map((r) => {
          const ch = calculateTeamChances(r.name, snapshot.matches);
          const posColor =
            ch.status === "qualified"
              ? "bg-emerald-600 text-white"
              : ch.status === "eliminated"
                ? "bg-rose-600 text-white"
                : "bg-amber-400 text-neutral-950";
          return (
            <div key={r.name} className="px-5 py-3 flex items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3 min-w-0">
                <span className={`w-6 h-6 rounded-full font-mono font-bold flex items-center justify-center shrink-0 ${posColor}`}>
                  {r.pos}
                </span>
                <img src={r.logo} alt={r.name} className="w-6 h-6 object-contain shrink-0" />
                <span className="font-display font-bold text-sm text-neutral-900 truncate">{r.name}</span>
              </div>
              <div className="flex items-center gap-4 font-mono tabular-nums shrink-0">
                <span className="text-neutral-500">{r.pj} PJ</span>
                <span className="text-neutral-500">{r.dg >= 0 ? `+${r.dg}` : r.dg} DG</span>
                <span className="font-bold text-sm text-primary-500 w-12 text-right">{r.pts} pts</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-10 py-6 md:py-8">
      {/* Cabecera compacta del dashboard */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-6 mb-6 border-b border-neutral-200">
        <div>
          <h1 className="font-display font-bold text-3xl text-neutral-900">Panel de Administración</h1>
          <p className="text-xs text-neutral-500 mt-0.5">Liga CRV · Gestión en tiempo real</p>
        </div>
        <span className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-neutral-900 text-white font-mono text-xs font-bold">
          <span className="w-2 h-2 rounded-full bg-primary-400" aria-hidden="true" />
          <span>{isSuper ? "El Supremo" : "Colaborador"}</span>
        </span>
      </div>

      {toast && (
        <div className="mb-6 rounded-2xl bg-primary-100 border border-primary-200 text-primary-500 px-5 py-3 text-sm font-semibold flex items-center gap-2 anim-panel">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{toast}</span>
        </div>
      )}

      {/* Navegación móvil horizontal deslizable */}
      <nav
        aria-label="Secciones de administración"
        className="lg:hidden mb-5 -mx-4 px-4 py-2 bg-white/95 backdrop-blur-md border-y border-neutral-200 overflow-x-auto no-scrollbar flex items-center gap-1.5 sticky top-12 z-30"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = section === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setSection(item.id)}
              className={`shrink-0 whitespace-nowrap flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-display font-bold transition-all cursor-pointer active:scale-95 ${
                active
                  ? "bg-neutral-900 text-white shadow-xs"
                  : "bg-neutral-100 text-neutral-600"
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{item.label}</span>
              {item.badge && (
                <span className={`px-1.5 py-0.5 rounded-md font-mono text-[10px] ${active ? "bg-white/15 text-white" : "bg-white text-neutral-600"}`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Layout Sidebar + Contenido */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* SIDEBAR FIJA IZQUIERDA (PC) */}
        <aside className="hidden lg:block lg:col-span-3 xl:col-span-2 lg:sticky lg:top-24">
          <div className="rounded-3xl border border-neutral-200 bg-white p-3 space-y-1 shadow-xs">
            <p className="px-3 py-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-400">
              Secciones Habilitadas
            </p>
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl text-xs font-display font-bold transition-all cursor-pointer ${
                    active
                      ? "bg-neutral-900 text-white shadow-xs"
                      : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900"
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </span>
                  {item.badge && (
                    <span
                      className={`px-2 py-0.5 rounded-lg font-mono text-[10px] font-bold tabular-nums shrink-0 ${
                        active ? "bg-white/15 text-white" : "bg-neutral-100 text-neutral-600"
                      }`}
                    >
                      {item.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </aside>

        {/* ÁREA PRINCIPAL */}
        <div className="lg:col-span-9 xl:col-span-10 min-w-0 space-y-6">
          {/* ============================================================== */}
          {/* 1. RESUMEN GENERAL                                             */}
          {/* ============================================================== */}
          {section === "resumen" && (
            <div className="space-y-6 anim-panel">
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-3xl border border-neutral-200 bg-white p-5">
                  <p className="font-mono text-xs text-neutral-500">En Vivo Ahora</p>
                  <p className="font-mono text-3xl font-bold text-rose-600 tabular-nums mt-1">{liveMatches.length}</p>
                </div>
                <div className="rounded-3xl border border-neutral-200 bg-white p-5">
                  <p className="font-mono text-xs text-neutral-500">Cartelera Próxima</p>
                  <p className="font-mono text-3xl font-bold text-primary-500 tabular-nums mt-1">{scheduledMatches.length}</p>
                </div>
                <div className="rounded-3xl border border-neutral-200 bg-white p-5">
                  <p className="font-mono text-xs text-neutral-500">Partidos Registrados</p>
                  <p className="font-mono text-3xl font-bold text-neutral-900 tabular-nums mt-1">{snapshot.matches.length}</p>
                </div>
                <div className="rounded-3xl border border-neutral-200 bg-white p-5">
                  <p className="font-mono text-xs text-neutral-500">Última Jornada</p>
                  <p className="font-mono text-3xl font-bold text-neutral-900 tabular-nums mt-1">J{latestWeek}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setSection("cartelera")}
                  className="text-left rounded-3xl border-2 border-neutral-200 hover:border-primary-500 bg-white p-6 transition-all cursor-pointer space-y-1.5"
                >
                  <p className="font-display font-bold text-xl text-neutral-900">Controlar Partido En Vivo</p>
                  <p className="text-xs text-neutral-500">Activa partidos, mueve goles en vivo, marca forfait o finaliza encuentros.</p>
                </button>
                <button
                  type="button"
                  onClick={() => setSection("resultados")}
                  className="text-left rounded-3xl border-2 border-neutral-200 hover:border-primary-500 bg-white p-6 transition-all cursor-pointer space-y-1.5"
                >
                  <p className="font-display font-bold text-xl text-neutral-900">Editar Marcadores por Jornada</p>
                  <p className="text-xs text-neutral-500">Edita resultados directamente en fila filtrando por J1–J{latestWeek}.</p>
                </button>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 2. CARTELERA Y PARTIDO EN DIRECTO (COMO CAPTURA 1)             */}
          {/* ============================================================== */}
          {section === "cartelera" && (
            <div className="space-y-6 anim-panel">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-neutral-900">
                    Cartelera y Partido en Directo
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Edita equipos, fecha, hora (12h Panamá) y controla los goles en directo desde la misma fila.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowNewUpcomingForm((v) => !v)}
                  className="px-4 py-2.5 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>Programar Partido</span>
                </button>
              </div>

              {hasUpcomingChanges && (
                <div className="sticky top-24 z-30 rounded-2xl bg-neutral-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                  <span className="text-xs font-semibold">
                    Tienes cambios en la cartelera o marcador en vivo sin publicar.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftUpcoming(snapshot.upcomingMatches)}
                      className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                    >
                      Descartar
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handlePublishUpcoming}
                      className="px-4 py-1.5 rounded-full bg-primary-500 hover:bg-primary-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busy ? "Publicando..." : "Publicar Cambios"}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Formulario compacto desplegable para programar partido */}
              {showNewUpcomingForm && (
                <form
                  onSubmit={handleAddUpcomingDraft}
                  className="rounded-3xl border-2 border-primary-200 bg-primary-50/40 p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end anim-panel"
                >
                  <div className="md:col-span-3 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Local</span>
                    <GroupedTeamSelect value={upHome} onChange={setUpHome} ariaLabel="Equipo local" className="w-full" />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Visitante</span>
                    <GroupedTeamSelect value={upAway} onChange={setUpAway} ariaLabel="Equipo visitante" className="w-full" />
                  </div>
                  <div className="md:col-span-4 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Día y Hora (12h · Panamá)</span>
                    <DateTimePicker
                      date={upDate}
                      onDateChange={setUpDate}
                      time={upTime}
                      onTimeChange={setUpTime}
                      showTime
                      className="w-full"
                    />
                  </div>
                  <div className="md:col-span-2 flex gap-2">
                    <button
                      type="submit"
                      className="flex-1 py-2 px-3 rounded-xl bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs cursor-pointer"
                    >
                      Añadir
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowNewUpcomingForm(false)}
                      aria-label="Cerrar formulario"
                      className="p-2 rounded-xl border border-neutral-200 bg-white text-neutral-500 cursor-pointer"
                    >
                      <X className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                </form>
              )}

              {/* BLOQUE 1: PARTIDO EN DIRECTO (EN VIVO) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-600 animate-pulse" />
                    <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-900">
                      Partido en Directo (En Vivo)
                    </h3>
                  </div>
                  <span className="font-mono text-xs text-neutral-500">
                    {liveMatches.length} {liveMatches.length === 1 ? "partido en vivo" : "partidos en vivo"}
                  </span>
                </div>

                {liveMatches.length === 0 ? (
                  <div className="rounded-3xl border border-dashed border-neutral-300 bg-white p-6 text-center text-xs text-neutral-500">
                    No hay partidos en directo. Pulsa <strong>Poner En Directo</strong> en cualquier partido programado abajo.
                  </div>
                ) : (
                  liveMatches.map((item) => {
                    const homeName = cleanTeamName(item.home);
                    const awayName = cleanTeamName(item.away);
                    const gh = Number(item.gh ?? 0);
                    const ga = Number(item.ga ?? 0);
                    return (
                      <div
                        key={item.id}
                        className="rounded-3xl border-2 border-rose-300 bg-white p-5 flex flex-col xl:flex-row xl:items-center justify-between gap-5 shadow-xs"
                      >
                        {/* Equipos + steppers - 0 + y marcador central */}
                        <div className="flex flex-wrap items-center justify-center gap-4 flex-1">
                          <div className="flex items-center gap-3">
                            <div className="flex flex-col items-end">
                              <span className="font-display font-bold text-sm text-neutral-900">{homeName}</span>
                              <div className="flex items-center gap-1.5 mt-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeltaLiveScore(item.id, "gh", -1)}
                                  aria-label={`Restar gol a ${homeName}`}
                                  className="w-7 h-7 rounded-lg border border-neutral-200 hover:border-primary-500 flex items-center justify-center cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <span className="w-8 text-center font-mono font-bold text-base bg-neutral-100 rounded-lg py-0.5 tabular-nums">
                                  {gh}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeltaLiveScore(item.id, "gh", 1)}
                                  aria-label={`Sumar gol a ${homeName}`}
                                  className="w-7 h-7 rounded-lg border border-neutral-200 hover:border-emerald-500 text-emerald-600 flex items-center justify-center cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                            <img src={getTeamLogo(homeName)} alt={homeName} className="w-11 h-11 object-contain rounded-xl border border-neutral-100 p-1" />
                          </div>

                          <div className="flex flex-col items-center px-2">
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-neutral-900 text-white font-mono text-[10px] font-bold uppercase">
                              <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
                              En Vivo
                            </span>
                            <span className="font-mono font-bold text-2xl text-neutral-900 mt-1 tabular-nums">
                              {gh} - {ga}
                            </span>
                          </div>

                          <div className="flex items-center gap-3">
                            <img src={getTeamLogo(awayName)} alt={awayName} className="w-11 h-11 object-contain rounded-xl border border-neutral-100 p-1" />
                            <div className="flex flex-col items-start">
                              <span className="font-display font-bold text-sm text-neutral-900">{awayName}</span>
                              <div className="flex items-center gap-1.5 mt-1.5">
                                <button
                                  type="button"
                                  onClick={() => handleDeltaLiveScore(item.id, "ga", -1)}
                                  aria-label={`Restar gol a ${awayName}`}
                                  className="w-7 h-7 rounded-lg border border-neutral-200 hover:border-primary-500 flex items-center justify-center cursor-pointer"
                                >
                                  <Minus className="w-3 h-3" aria-hidden="true" />
                                </button>
                                <span className="w-8 text-center font-mono font-bold text-base bg-neutral-100 rounded-lg py-0.5 tabular-nums">
                                  {ga}
                                </span>
                                <button
                                  type="button"
                                  onClick={() => handleDeltaLiveScore(item.id, "ga", 1)}
                                  aria-label={`Sumar gol a ${awayName}`}
                                  className="w-7 h-7 rounded-lg border border-neutral-200 hover:border-emerald-500 text-emerald-600 flex items-center justify-center cursor-pointer"
                                >
                                  <Plus className="w-3 h-3" aria-hidden="true" />
                                </button>
                              </div>
                            </div>
                          </div>
                        </div>

                        {/* Controles derechos: Estado, Día, Terminar, Forfait, Indefinido, Eliminar */}
                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <select
                            aria-label="Estado del partido"
                            value={item.status || "en_vivo"}
                            onChange={(e) => updateDraftUpcoming(item.id, { status: e.target.value })}
                            className="px-3 py-2 rounded-xl border border-neutral-200 bg-white text-xs font-bold"
                          >
                            <option value="en_vivo">En Directo</option>
                            <option value="proximo">Próximo</option>
                          </select>

                          <DateTimePicker
                            date={item.date || getPanamaTodayISO()}
                            onDateChange={(iso) => updateDraftUpcoming(item.id, { date: iso })}
                            time={item.time}
                            onTimeChange={(t) => updateDraftUpcoming(item.id, { time: t })}
                            showTime
                            className="w-60"
                          />

                          <button
                            type="button"
                            onClick={() => {
                              setFinishModalMatch(item);
                              setFinishModalMode("finish");
                              setFinishModalWeek(latestWeek);
                              setFinishModalForfait(Boolean(item.isForfait));
                            }}
                            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Terminar</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateDraftUpcoming(item.id, { isForfait: !item.isForfait })}
                            className={`px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                              item.isForfait
                                ? "bg-rose-600 border-rose-600 text-white"
                                : "border-neutral-200 text-neutral-700 hover:border-neutral-400"
                            }`}
                          >
                            Forfait
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFinishModalMatch(item);
                              setFinishModalMode("indefinite");
                              setFinishModalWeek(latestWeek);
                              setFinishModalForfait(false);
                            }}
                            className="px-3 py-2 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Indefinido</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDraftUpcoming((prev) => prev.filter((x) => x.id !== item.id))}
                            aria-label="Eliminar partido en vivo"
                            className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {/* BLOQUE 2: PRÓXIMOS PARTIDOS PROGRAMADOS (EDICIÓN INLINE) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-900 flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-primary-500" aria-hidden="true" />
                    Próximos Partidos Programados
                  </h3>
                  <span className="font-mono text-xs text-neutral-500">{scheduledMatches.length} en espera</span>
                </div>

                {scheduledMatches.map((item) => {
                  const homeName = cleanTeamName(item.home);
                  const awayName = cleanTeamName(item.away);
                  return (
                    <div
                      key={item.id}
                      className="rounded-3xl border border-neutral-200 bg-white p-5 space-y-4 shadow-xs"
                    >
                      {/* Fila superior: Escudos + Selectores inline de equipos */}
                      <div className="rounded-2xl bg-neutral-50 border border-neutral-100 px-4 py-3 flex flex-wrap items-center justify-center gap-3">
                        <img src={getTeamLogo(homeName)} alt={homeName} className="w-8 h-8 object-contain" />
                        <GroupedTeamSelect
                          value={homeName}
                          onChange={(val) => updateDraftUpcoming(item.id, { home: val })}
                          ariaLabel="Cambiar equipo local"
                          className="min-w-[11rem]"
                        />
                        <span className="px-2.5 py-0.5 rounded-lg bg-white border border-neutral-200 font-mono text-xs font-bold text-neutral-500">
                          VS
                        </span>
                        <GroupedTeamSelect
                          value={awayName}
                          onChange={(val) => updateDraftUpcoming(item.id, { away: val })}
                          ariaLabel="Cambiar equipo visitante"
                          className="min-w-[11rem]"
                        />
                        <img src={getTeamLogo(awayName)} alt={awayName} className="w-8 h-8 object-contain" />
                      </div>

                      {/* Fila inferior: Día, Hora, Estado + Poner En Directo, Forfait, Indefinido, Eliminar */}
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-3">
                          <DateTimePicker
                            date={item.date || getPanamaTodayISO()}
                            onDateChange={(iso) => updateDraftUpcoming(item.id, { date: iso })}
                            time={item.time}
                            onTimeChange={(t) => updateDraftUpcoming(item.id, { time: t })}
                            showTime
                            className="w-64"
                          />

                          <select
                            aria-label="Estado"
                            value={item.status || "proximo"}
                            onChange={(e) =>
                              updateDraftUpcoming(item.id, {
                                status: e.target.value,
                                gh: item.gh ?? 0,
                                ga: item.ga ?? 0,
                              })
                            }
                            className="px-3 py-1.5 rounded-xl border border-neutral-200 bg-white text-xs font-bold"
                          >
                            <option value="proximo">Próximo</option>
                            <option value="en_vivo">En Directo</option>
                          </select>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              updateDraftUpcoming(item.id, { status: "en_vivo", gh: item.gh ?? 0, ga: item.ga ?? 0 })
                            }
                            className="px-3.5 py-1.5 rounded-xl border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-700 font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                          >
                            <span className="w-2 h-2 rounded-full bg-rose-600" />
                            <span>Poner En Directo</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => updateDraftUpcoming(item.id, { isForfait: !item.isForfait })}
                            className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                              item.isForfait
                                ? "bg-rose-600 border-rose-600 text-white"
                                : "border-neutral-200 text-neutral-700 hover:border-neutral-400"
                            }`}
                          >
                            Forfait
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFinishModalMatch(item);
                              setFinishModalMode("indefinite");
                              setFinishModalWeek(latestWeek);
                              setFinishModalForfait(false);
                            }}
                            className="px-3 py-1.5 rounded-xl border border-amber-400 bg-amber-50 hover:bg-amber-100 text-amber-900 text-xs font-bold inline-flex items-center gap-1 cursor-pointer transition-colors"
                          >
                            <HelpCircle className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Indefinido</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setDraftUpcoming((prev) => prev.filter((x) => x.id !== item.id))}
                            aria-label={`Eliminar ${homeName} vs ${awayName}`}
                            className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                          >
                            <Trash2 className="w-4 h-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 3. MARCADORES Y RESULTADOS (EDICIÓN INLINE COMO CAPTURA 2)     */}
          {/* ============================================================== */}
          {section === "resultados" && (
            <div className="space-y-5 anim-panel">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div>
                  <h2 className="font-display font-bold text-2xl text-neutral-900">
                    Gestión de Marcadores y Resultados
                  </h2>
                  <p className="text-xs text-neutral-500">
                    Modifica cualquier marcador directamente en la fila. La clasificación se recalcula al guardar.
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-xs text-neutral-500 tabular-nums">
                    {filteredDraftMatches.length} partidos mostrados
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowNewResultForm((v) => !v)}
                    className="px-4 py-2 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                  >
                    <Plus className="w-4 h-4" aria-hidden="true" />
                    <span>Nuevo Partido</span>
                  </button>
                </div>
              </div>

              {hasMatchesChanges && (
                <div className="sticky top-24 z-30 rounded-2xl bg-neutral-900 text-white px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 shadow-lg">
                  <span className="text-xs font-semibold">
                    Tienes modificaciones de marcadores sin guardar. Guárdalas para actualizar las tablas.
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setDraftMatches(snapshot.matches)}
                      className="px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white/20 text-xs font-bold cursor-pointer"
                    >
                      Descartar
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleSaveDraftMatches}
                      className="px-4 py-1.5 rounded-full bg-primary-500 hover:bg-primary-400 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                    >
                      <Save className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>{busy ? "Guardando..." : "Guardar cambios"}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Formulario rápido para nuevo resultado */}
              {showNewResultForm && (
                <form
                  onSubmit={handleCreateDraftResult}
                  className="rounded-3xl border-2 border-primary-200 bg-primary-50/40 p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end anim-panel"
                >
                  <div className="md:col-span-1 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Jornada</span>
                    <input
                      type="number"
                      min={1}
                      max={30}
                      value={newResWeek}
                      onChange={(e) => setNewResWeek(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-white font-mono text-xs font-bold"
                    />
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Local</span>
                    <GroupedTeamSelect value={newResHome} onChange={setNewResHome} ariaLabel="Nuevo local" className="w-full" />
                  </div>
                  <div className="md:col-span-2 grid grid-cols-2 gap-1.5">
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-neutral-600">GL</span>
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={newResGh}
                        onChange={(e) => setNewResGh(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-xl border border-neutral-200 bg-white font-mono text-xs font-bold text-center"
                      />
                    </div>
                    <div className="space-y-1">
                      <span className="text-[11px] font-bold text-neutral-600">GV</span>
                      <input
                        type="number"
                        min={0}
                        max={30}
                        value={newResGa}
                        onChange={(e) => setNewResGa(e.target.value)}
                        className="w-full px-2 py-1.5 rounded-xl border border-neutral-200 bg-white font-mono text-xs font-bold text-center"
                      />
                    </div>
                  </div>
                  <div className="md:col-span-3 space-y-1">
                    <span className="text-[11px] font-bold text-neutral-600">Visitante</span>
                    <GroupedTeamSelect value={newResAway} onChange={setNewResAway} ariaLabel="Nuevo visitante" className="w-full" />
                  </div>
                  <div className="md:col-span-3 flex items-center gap-2">
                    <label className="flex items-center gap-1.5 text-xs font-semibold text-neutral-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={newResForfait}
                        onChange={(e) => setNewResForfait(e.target.checked)}
                        className="accent-primary-500"
                      />
                      <span>Forfait</span>
                    </label>
                    <button
                      type="submit"
                      className="flex-1 py-2 px-3 rounded-xl bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs cursor-pointer"
                    >
                      Añadir
                    </button>
                  </div>
                </form>
              )}

              {/* Barra de filtros por jornada + búsqueda (exacta como captura 2) */}
              <div className="rounded-2xl border border-neutral-200 bg-white p-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
                <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
                  <span className="font-mono text-[11px] font-bold uppercase text-neutral-400 px-1 shrink-0">
                    Jornada:
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setHasPickedWeek(true);
                      setSelectedWeek("all");
                    }}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                      selectedWeek === "all"
                        ? "bg-neutral-900 text-white"
                        : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                    }`}
                  >
                    Todas ({draftMatches.length})
                  </button>
                  {availableWeeks.map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => {
                        setHasPickedWeek(true);
                        setSelectedWeek(w);
                      }}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer shrink-0 transition-colors ${
                        selectedWeek === w
                          ? "bg-neutral-900 text-white"
                          : "bg-neutral-100 text-neutral-600 hover:bg-neutral-200"
                      }`}
                    >
                      J{w} {w === latestWeek ? "(Última)" : ""}
                    </button>
                  ))}
                </div>

                <div className="relative w-full md:w-64 shrink-0">
                  <Search className="w-4 h-4 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    type="search"
                    value={resultSearch}
                    onChange={(e) => setResultSearch(e.target.value)}
                    placeholder="Buscar por equipo..."
                    aria-label="Buscar por equipo"
                    className="w-full pl-9 pr-3 py-1.5 rounded-xl border border-neutral-200 bg-neutral-50 text-xs outline-none focus:border-primary-500"
                  />
                </div>
              </div>

              {/* Filas de partidos editables INLINE */}
              <div className="space-y-3">
                {filteredDraftMatches.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-neutral-200 hover:border-neutral-300 bg-white px-4 py-3.5 flex flex-col xl:flex-row xl:items-center justify-between gap-4 shadow-2xs transition-colors"
                  >
                    {/* Jornada + #ID */}
                    <div className="flex items-center gap-2 shrink-0">
                      <select
                        aria-label={`Jornada del partido ${m.id}`}
                        value={String(m.semana)}
                        onChange={(e) => updateDraftMatch(m.id, { semana: e.target.value })}
                        className="px-2.5 py-1.5 rounded-xl border border-neutral-200 bg-white font-mono text-xs font-bold"
                      >
                        {["1", "2", "3", "4", "5", "6", "7", "8", "9", "10"].map((w) => (
                          <option key={w} value={w}>J{w}</option>
                        ))}
                      </select>
                      <span className="font-mono text-[11px] text-neutral-400">#{m.id}</span>
                    </div>

                    {/* Local + Marcador editable + Visitante */}
                    <div className="flex flex-wrap items-center justify-center gap-3 flex-1">
                      <div className="flex items-center gap-2.5">
                        <div className="flex flex-col items-end gap-1">
                          <span className="font-display font-bold text-xs text-neutral-900">{m.home}</span>
                          <GroupedTeamSelect
                            value={m.home}
                            onChange={(val) => updateDraftMatch(m.id, { home: val })}
                            ariaLabel={`Local del partido ${m.id}`}
                          />
                        </div>
                        <img src={m.homeLogo} alt={m.home} className="w-8 h-8 object-contain shrink-0" />
                      </div>

                      <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-2xl bg-neutral-50 border border-neutral-200">
                        <input
                          type="number"
                          min={0}
                          max={30}
                          aria-label={`Goles de ${m.home}`}
                          value={m.gh === null ? "" : m.gh}
                          placeholder="-"
                          onChange={(e) =>
                            updateDraftMatch(m.id, {
                              gh: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                              estado: m.isForfait ? "Forfait" : "Finalizado",
                            })
                          }
                          className="w-11 py-1 rounded-lg border border-neutral-200 bg-white text-center font-mono font-bold text-sm tabular-nums"
                        />
                        <span className="font-mono font-bold text-neutral-400">:</span>
                        <input
                          type="number"
                          min={0}
                          max={30}
                          aria-label={`Goles de ${m.away}`}
                          value={m.ga === null ? "" : m.ga}
                          placeholder="-"
                          onChange={(e) =>
                            updateDraftMatch(m.id, {
                              ga: e.target.value === "" ? null : Math.max(0, Number(e.target.value)),
                              estado: m.isForfait ? "Forfait" : "Finalizado",
                            })
                          }
                          className="w-11 py-1 rounded-lg border border-neutral-200 bg-white text-center font-mono font-bold text-sm tabular-nums"
                        />
                      </div>

                      <div className="flex items-center gap-2.5">
                        <img src={m.awayLogo} alt={m.away} className="w-8 h-8 object-contain shrink-0" />
                        <div className="flex flex-col items-start gap-1">
                          <span className="font-display font-bold text-xs text-neutral-900">{m.away}</span>
                          <GroupedTeamSelect
                            value={m.away}
                            onChange={(val) => updateDraftMatch(m.id, { away: val })}
                            ariaLabel={`Visitante del partido ${m.id}`}
                          />
                        </div>
                      </div>
                    </div>

                    {/* Acciones derechas: Forfait, Indefinir, Eliminar */}
                    <div className="flex items-center gap-2 shrink-0 justify-end">
                      <button
                        type="button"
                        onClick={() =>
                          updateDraftMatch(m.id, {
                            isForfait: !m.isForfait,
                            estado: !m.isForfait ? "Forfait" : "Finalizado",
                          })
                        }
                        className={`px-3 py-1.5 rounded-xl border text-xs font-bold cursor-pointer transition-colors ${
                          m.isForfait
                            ? "bg-rose-600 border-rose-600 text-white"
                            : "border-neutral-200 text-neutral-700 hover:border-neutral-400"
                        }`}
                      >
                        Forfait
                      </button>

                      <button
                        type="button"
                        onClick={() =>
                          updateDraftMatch(m.id, { gh: null, ga: null, estado: "Indefinido", isForfait: false })
                        }
                        className="px-2.5 py-1.5 rounded-xl text-xs font-semibold text-neutral-500 hover:text-neutral-900 hover:bg-neutral-100 cursor-pointer transition-colors"
                      >
                        Indefinir
                      </button>

                      <button
                        type="button"
                        onClick={() => setDraftMatches((prev) => prev.filter((item) => item.id !== m.id))}
                        aria-label={`Eliminar partido ${m.home} vs ${m.away}`}
                        className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer transition-colors"
                      >
                        <Trash2 className="w-4 h-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* 4. TABLAS DE POSICIONES                                        */}
          {/* ============================================================== */}
          {section === "tablas" && (
            <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 anim-panel">
              {renderQuickTable("Combo 1 · Grupo A", snapshot.combo1)}
              {renderQuickTable("Combo 2 · Grupo B", snapshot.combo2)}
            </div>
          )}

          {/* ============================================================== */}
          {/* 5. ACCESOS Y ROLES (EXCLUSIVO DE EL SUPREMO)                   */}
          {/* ============================================================== */}
          {section === "accesos" && isSuper && (
            <div className="space-y-6 anim-panel">
              <div className="rounded-3xl bg-neutral-900 text-white p-5 flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-2xl bg-primary-500/20 text-primary-400 flex items-center justify-center">
                    <ShieldCheck className="w-6 h-6" aria-hidden="true" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-primary-400">
                      Propietario Supremo
                    </p>
                    <p className="font-mono text-sm font-bold">{SUPER_ADMIN_EMAIL}</p>
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 font-mono text-xs">
                  <Lock className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
                  Privilegios Permanentes
                </span>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <form
                  onSubmit={handleSaveCollaborator}
                  className="lg:col-span-5 rounded-3xl border border-neutral-200 bg-white p-6 space-y-4"
                >
                  <div className="flex items-center gap-2 pb-2 border-b border-neutral-100">
                    <UserCheck className="w-4 h-4 text-primary-500" aria-hidden="true" />
                    <h3 className="font-display font-bold text-base text-neutral-900">
                      Otorgar Acceso a Colaborador
                    </h3>
                  </div>

                  <label className="block space-y-1 text-xs font-semibold text-neutral-600">
                    <span>Correo Electrónico (Clerk)</span>
                    <input
                      type="email"
                      required
                      value={collabEmail}
                      onChange={(e) => setCollabEmail(e.target.value)}
                      placeholder="colaborador@gmail.com"
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 text-xs"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-neutral-600">
                    <span>Nombre (Opcional)</span>
                    <input
                      type="text"
                      value={collabName}
                      onChange={(e) => setCollabName(e.target.value)}
                      placeholder="Ej. Carlos - Mesa de Control"
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 text-xs"
                    />
                  </label>

                  <label className="block space-y-1 text-xs font-semibold text-neutral-600">
                    <span>Rol Rápido</span>
                    <select
                      value={collabRole}
                      onChange={(e) => handleSelectRolePreset(e.target.value)}
                      className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 text-xs font-bold bg-white"
                    >
                      {ROLE_PRESETS.map((r) => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </label>

                  <div className="space-y-1.5">
                    <span className="text-xs font-semibold text-neutral-600">Secciones Permitidas</span>
                    <div className="grid grid-cols-2 gap-2">
                      {ASSIGNABLE_AREAS.map((area) => {
                        const checked = collabAreas.includes(area.id);
                        return (
                          <button
                            key={area.id}
                            type="button"
                            onClick={() => handleToggleCollabArea(area.id)}
                            className={`px-3 py-2 rounded-xl border text-left text-xs font-semibold flex items-center justify-between cursor-pointer transition-colors ${
                              checked
                                ? "bg-primary-100 border-primary-400 text-primary-500"
                                : "border-neutral-200 text-neutral-600"
                            }`}
                          >
                            <span className="truncate">{area.label}</span>
                            {checked && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={busy}
                    className="w-full py-2.5 px-4 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-xs cursor-pointer transition-colors disabled:opacity-60"
                  >
                    Guardar Acceso
                  </button>
                </form>

                <div className="lg:col-span-7 rounded-3xl border border-neutral-200 bg-white p-6 space-y-3">
                  <h3 className="font-display font-bold text-base text-neutral-900">
                    Colaboradores Activos ({collaborators.length})
                  </h3>
                  {collaborators.length === 0 ? (
                    <p className="text-xs text-neutral-500 py-4">
                      Solo tú tienes acceso actualmente. Agrega correos en el formulario para delegar secciones.
                    </p>
                  ) : (
                    collaborators.map((c) => (
                      <div
                        key={c.email}
                        className="rounded-2xl border border-neutral-200 px-4 py-3 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="font-display font-bold text-sm text-neutral-900 truncate">
                            {c.name || c.email}
                          </p>
                          <p className="font-mono text-[11px] text-neutral-500 truncate">{c.email}</p>
                          <div className="flex flex-wrap gap-1 mt-1.5">
                            {c.permissions.map((p) => (
                              <span key={p} className="px-2 py-0.5 rounded-md bg-neutral-100 font-mono text-[10px] font-bold text-neutral-600">
                                {p}
                              </span>
                            ))}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => deleteCollaborator(c.email)}
                          aria-label={`Revocar acceso a ${c.email}`}
                          className="p-2 rounded-xl text-neutral-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" aria-hidden="true" />
                        </button>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Modal de confirmación para Terminar o Indefinir un partido */}
      {finishModalMatch && (
        <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-3xl bg-white border border-neutral-200 p-6 space-y-5 shadow-2xl anim-panel">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h3 className="font-display font-bold text-xl text-neutral-900">
                  {finishModalMode === "finish" ? "Finalizar Partido" : "Marcar como Indefinido"}
                </h3>
                <p className="text-xs text-neutral-500 mt-0.5">
                  {cleanTeamName(finishModalMatch.home)}{" "}
                  {finishModalMode === "finish"
                    ? `${finishModalMatch.gh ?? 0} - ${finishModalMatch.ga ?? 0}`
                    : "vs"}{" "}
                  {cleanTeamName(finishModalMatch.away)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFinishModalMatch(null)}
                aria-label="Cerrar modal"
                className="p-1.5 rounded-full hover:bg-neutral-100 cursor-pointer"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="space-y-3">
              <label className="block space-y-1 text-xs font-semibold text-neutral-600">
                <span>¿A qué Jornada se asigna?</span>
                <input
                  type="number"
                  min={1}
                  max={30}
                  value={finishModalWeek}
                  onChange={(e) => setFinishModalWeek(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl border border-neutral-200 font-mono text-sm font-bold"
                />
              </label>

              {finishModalMode === "finish" && (
                <label className="flex items-center gap-2 text-xs font-semibold text-neutral-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={finishModalForfait}
                    onChange={(e) => setFinishModalForfait(e.target.checked)}
                    className="accent-primary-500 w-4 h-4"
                  />
                  <span>Registrar como victoria por Forfait</span>
                </label>
              )}
            </div>

            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setFinishModalMatch(null)}
                className="px-4 py-2 rounded-full border border-neutral-200 text-xs font-bold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={handleConfirmFinishModal}
                className={`px-5 py-2 rounded-full text-white text-xs font-bold cursor-pointer disabled:opacity-60 ${
                  finishModalMode === "finish"
                    ? "bg-emerald-600 hover:bg-emerald-500"
                    : "bg-amber-500 hover:bg-amber-400 text-neutral-950"
                }`}
              >
                {busy
                  ? "Guardando..."
                  : finishModalMode === "finish"
                    ? "Confirmar y Actualizar Tablas"
                    : "Guardar como Indefinido"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function AdminGuardGate() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { snapshot, loading } = useLeague();
  const canAccess = canUserAccessDashboard(user, snapshot.collaborators || []);

  useEffect(() => {
    if (!isLoaded) return;
    if (!isSignedIn) {
      window.location.replace("/");
      return;
    }
    if (!loading && !canAccess) {
      window.location.replace("/");
    }
  }, [isLoaded, isSignedIn, loading, canAccess]);

  if (!isLoaded || !isSignedIn || (loading && !canAccess) || !canAccess) {
    return (
      <div className="min-h-[60vh] w-full flex items-center justify-center">
        <div className="w-7 h-7 rounded-full border-2 border-neutral-200 border-t-primary-500 animate-spin" />
      </div>
    );
  }

  return <AdminPanelContent />;
}

export default function AdminPanel() {
  if (!hasClerkConfigured()) {
    if (typeof window !== "undefined") window.location.replace("/");
    return null;
  }
  return (
    <ClerkShell>
      <LeagueProvider>
        <AdminGuardGate />
      </LeagueProvider>
    </ClerkShell>
  );
}
