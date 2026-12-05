import { useEffect, useMemo, useState } from "react";
import { Calendar, Search, Shield, Swords } from "lucide-react";
import { cleanTeamName, getTeamLogo, type LeagueMatch, type UpcomingMatch } from "@/data/seedData";
import { LeagueProvider, useLeague } from "@/lib/LeagueProvider";
import { formatTime12h } from "@/lib/panamaTime";
import { MatchSheet, type MatchSheetItem } from "./MatchSheet";
import { TeamDrawer } from "./TeamDrawer";

type SelectedItem =
  | { kind: "played"; match: LeagueMatch }
  | { kind: "upcoming"; match: UpcomingMatch }
  | null;

function MatchesExplorerContent() {
  const { snapshot } = useLeague();
  const weeks = useMemo(() => {
    const set = new Set(snapshot.matches.map((m) => String(m.semana)));
    return Array.from(set).sort((a, b) => Number(a) - Number(b));
  }, [snapshot.matches]);

  const latestWeek = weeks[weeks.length - 1] || "8";
  const [weekFilter, setWeekFilter] = useState<string>(latestWeek);
  const [hasPickedWeek, setHasPickedWeek] = useState<boolean>(false);
  const [comboFilter, setComboFilter] = useState<string>("all");
  const [search, setSearch] = useState<string>("");
  const [selected, setSelected] = useState<SelectedItem>(() =>
    snapshot.matches.length > 0 ? { kind: "played", match: snapshot.matches[snapshot.matches.length - 1] } : null,
  );
  const [mobileSheet, setMobileSheet] = useState<MatchSheetItem | null>(null);
  const [drawerTeam, setDrawerTeam] = useState<string | null>(null);

  useEffect(() => {
    if ((!hasPickedWeek || (weekFilter === "upcoming" && snapshot.upcomingMatches.length === 0)) && latestWeek) {
      setWeekFilter(latestWeek);
    }
  }, [latestWeek, hasPickedWeek, weekFilter, snapshot.upcomingMatches.length]);

  const filteredPlayed = useMemo(() => {
    if (weekFilter === "upcoming") return [];
    const q = search.trim().toUpperCase();
    return [...snapshot.matches]
      .filter((m) => String(m.semana) === String(weekFilter))
      .filter((m) => (comboFilter === "all" ? true : m.combo === comboFilter))
      .filter((m) => (!q ? true : m.home.includes(q) || m.away.includes(q)))
      .sort((a, b) => Number(b.semana) - Number(a.semana) || b.id - a.id);
  }, [snapshot.matches, weekFilter, comboFilter, search]);

  const filteredUpcoming = useMemo(() => {
    if (weekFilter !== "upcoming") return [];
    const q = search.trim().toUpperCase();
    return snapshot.upcomingMatches.filter((u) => {
      if (!q) return true;
      return cleanTeamName(u.home).includes(q) || cleanTeamName(u.away).includes(q);
    });
  }, [snapshot.upcomingMatches, weekFilter, search]);

  const allStandings = useMemo(
    () => [...snapshot.combo1, ...snapshot.combo2],
    [snapshot.combo1, snapshot.combo2],
  );

  const inspector = useMemo(() => {
    if (!selected) return null;
    const homeName = cleanTeamName(selected.match.home);
    const awayName = cleanTeamName(selected.match.away);
    const homeRow = allStandings.find((r) => r.name === homeName);
    const awayRow = allStandings.find((r) => r.name === awayName);
    const h2h = snapshot.matches.filter(
      (m) =>
        (m.home === homeName && m.away === awayName) || (m.home === awayName && m.away === homeName),
    );
    return { homeName, awayName, homeRow, awayRow, h2h };
  }, [selected, allStandings, snapshot.matches]);

  return (
    <div className="w-full">
      {/* ================================================================= */}
      {/* VISTA DE APLICACIÓN NATIVA (< 1024px: Celular, Tablet, Landscape) */}
      {/* ================================================================= */}
      <div className="lg:hidden w-full pb-4">
        {/* Barra sticky de Jornadas + Búsqueda compacta */}
        <div className="sticky top-12 z-30 bg-white/95 backdrop-blur-md border-b border-neutral-100 px-4 py-2.5 space-y-2">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {snapshot.upcomingMatches.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setHasPickedWeek(true);
                  setWeekFilter("upcoming");
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                  weekFilter === "upcoming"
                    ? "bg-primary-500 text-white"
                    : "bg-neutral-100 text-neutral-600"
                }`}
              >
                Próximos ({snapshot.upcomingMatches.length})
              </button>
            )}
            {[...weeks].reverse().map((w) => (
              <button
                key={w}
                type="button"
                onClick={() => {
                  setHasPickedWeek(true);
                  setWeekFilter(w);
                }}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-display font-bold transition-colors cursor-pointer ${
                  weekFilter === w
                    ? "bg-primary-500 text-white"
                    : "bg-neutral-100 text-neutral-600"
                }`}
              >
                Jornada {w}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-neutral-400 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
              <input
                type="search"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Buscar club..."
                aria-label="Buscar club"
                className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-neutral-100 border border-transparent focus:border-primary-500 focus:bg-white outline-none text-xs font-medium"
              />
            </div>
            {(["all", "Combo 1", "Combo 2"] as const).map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setComboFilter(c)}
                className={`shrink-0 px-2.5 py-1.5 rounded-xl text-[11px] font-mono font-bold cursor-pointer transition-colors ${
                  comboFilter === c
                    ? "bg-primary-100 text-primary-500"
                    : "bg-neutral-100 text-neutral-500"
                }`}
              >
                {c === "all" ? "Todos" : c === "Combo 1" ? "C1" : "C2"}
              </button>
            ))}
          </div>
        </div>

        <div className="px-4 pt-3 space-y-4">
          {filteredUpcoming.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-primary-500">
                En Cartelera ({filteredUpcoming.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2.5">
                {filteredUpcoming.map((up) => {
                  const isLive = up.status === "en_vivo";
                  return (
                    <button
                      key={up.id}
                      type="button"
                      onClick={() => setMobileSheet({ kind: "upcoming", match: up })}
                      className={`text-left rounded-2xl border p-3.5 flex flex-col gap-2 active:scale-[0.985] transition-transform cursor-pointer bg-white ${
                        isLive ? "border-emerald-500 ring-1 ring-emerald-400/30" : "border-neutral-200"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 border-b border-neutral-100 pb-1.5">
                        <span>{up.date || "Próxima fecha"}</span>
                        <span className={isLive ? "text-emerald-600 font-bold uppercase" : "text-primary-500 font-bold"}>
                          {isLive ? "● En Vivo" : formatTime12h(up.time)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img src={getTeamLogo(up.home)} alt={up.home} className="w-5 h-5 object-contain shrink-0" />
                          <span className="font-display font-bold text-xs text-neutral-900 truncate">{cleanTeamName(up.home)}</span>
                        </div>
                        <span className="font-mono font-bold text-xs tabular-nums">{isLive ? (up.gh ?? 0) : "-"}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <img src={getTeamLogo(up.away)} alt={up.away} className="w-5 h-5 object-contain shrink-0" />
                          <span className="font-display font-bold text-xs text-neutral-900 truncate">{cleanTeamName(up.away)}</span>
                        </div>
                        <span className="font-mono font-bold text-xs tabular-nums">{isLive ? (up.ga ?? 0) : "-"}</span>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredPlayed.length > 0 && (
            <div className="space-y-2">
              <p className="font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-400">
                Resultados ({filteredPlayed.length})
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2.5">
                {filteredPlayed.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setMobileSheet({ kind: "played", match: m })}
                    className="text-left rounded-2xl border border-neutral-200 bg-white p-3.5 flex flex-col gap-2 active:scale-[0.985] transition-transform cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-[10px] font-mono text-neutral-400 border-b border-neutral-100 pb-1.5">
                      <span className="font-bold text-neutral-600">Jornada {m.semana} · {m.combo}</span>
                      <span>{m.isForfait ? "Forfait" : m.estado}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={m.homeLogo} alt={m.home} className="w-5 h-5 object-contain shrink-0" />
                        <span className="font-display font-bold text-xs text-neutral-900 truncate">{m.home}</span>
                      </div>
                      <span className="font-mono font-bold text-sm text-neutral-900 tabular-nums">{m.gh ?? "-"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <img src={m.awayLogo} alt={m.away} className="w-5 h-5 object-contain shrink-0" />
                        <span className="font-display font-bold text-xs text-neutral-900 truncate">{m.away}</span>
                      </div>
                      <span className="font-mono font-bold text-sm text-neutral-900 tabular-nums">{m.ga ?? "-"}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* ================================================================= */}
      {/* VISTA DE ESCRITORIO COMPLETA (>= 1024px)                          */}
      {/* ================================================================= */}
      <div className="hidden lg:block max-w-7xl mx-auto px-6 lg:px-12 py-12 space-y-8">
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div className="space-y-1.5">
          <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary-500">
            Calendario & Resultados
          </span>
          <h1 className="font-display font-bold text-4xl xl:text-5xl text-neutral-900">
            Explorador de Partidos
          </h1>
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-neutral-400 absolute left-4 top-1/2 -translate-y-1/2" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar equipo..."
            aria-label="Buscar equipo en partidos"
            className="w-full pl-11 pr-4 py-3 rounded-full border-2 border-neutral-200 focus:border-primary-500 outline-none text-sm font-medium bg-white"
          />
        </div>
      </div>

      {/* Filtros deslizables en móvil + wraps en PC */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 bg-neutral-50 border border-neutral-200 rounded-3xl md:rounded-[2rem] p-3.5 md:p-4">
        <div className="flex flex-nowrap md:flex-wrap items-center gap-2 overflow-x-auto no-scrollbar pb-0.5" role="group" aria-label="Filtrar por semana">
          {snapshot.upcomingMatches.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setHasPickedWeek(true);
                setWeekFilter("upcoming");
              }}
              className={`shrink-0 whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-display font-bold cursor-pointer transition-colors ${
                weekFilter === "upcoming" ? "bg-primary-500 text-white" : "bg-white border border-neutral-200 text-neutral-700 hover:border-primary-400"
              }`}
            >
              Próximos ({snapshot.upcomingMatches.length})
            </button>
          )}
          {[...weeks].reverse().map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => {
                setHasPickedWeek(true);
                setWeekFilter(w);
              }}
              className={`shrink-0 whitespace-nowrap px-3.5 py-1.5 rounded-full text-xs font-mono font-bold cursor-pointer transition-colors ${
                weekFilter === w ? "bg-primary-500 text-white" : "bg-white border border-neutral-200 text-neutral-700 hover:border-primary-400"
              }`}
            >
              Jornada {w}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar" role="group" aria-label="Filtrar por combo">
          {["all", "Combo 1", "Combo 2"].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setComboFilter(c)}
              className={`shrink-0 whitespace-nowrap px-4 py-1.5 rounded-full text-xs font-display font-bold cursor-pointer transition-colors ${
                comboFilter === c ? "bg-primary-100 text-primary-500 border border-primary-200" : "bg-white border border-neutral-200 text-neutral-600"
              }`}
            >
              {c === "all" ? "Todos" : c}
            </button>
          ))}
        </div>
      </div>

      {/* Split-View PC: Listado + Inspector Lateral Sticky */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {filteredUpcoming.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-primary-500 flex items-center gap-2">
                <Calendar className="w-4 h-4" aria-hidden="true" />
                Cartelera Próxima ({filteredUpcoming.length})
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {filteredUpcoming.map((up) => {
                  const isActive = selected?.kind === "upcoming" && selected.match.id === up.id;
                  return (
                    <button
                      key={up.id}
                      type="button"
                      onClick={() => setSelected({ kind: "upcoming", match: up })}
                      className={`text-left rounded-3xl border-2 p-4 transition-colors cursor-pointer bg-white ${
                        isActive ? "border-primary-500 bg-primary-50/40" : "border-neutral-200 hover:border-primary-400"
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-mono text-neutral-500 mb-3">
                        <span>{up.date || "Próxima fecha"}</span>
                        <span className="px-2 py-0.5 rounded-full bg-primary-100 text-primary-500 font-bold">
                          {formatTime12h(up.time)}
                        </span>
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center gap-2.5">
                          <img src={getTeamLogo(up.home)} alt={up.home} className="w-6 h-6 object-contain" />
                          <span className="font-display font-bold text-sm text-neutral-900 truncate">{cleanTeamName(up.home)}</span>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <img src={getTeamLogo(up.away)} alt={up.away} className="w-6 h-6 object-contain" />
                          <span className="font-display font-bold text-sm text-neutral-900 truncate">{cleanTeamName(up.away)}</span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {filteredPlayed.length > 0 && (
            <div className="space-y-3">
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                Resultados Registrados ({filteredPlayed.length})
              </h2>
              <div className="space-y-2.5">
                {filteredPlayed.map((m) => {
                  const isActive = selected?.kind === "played" && selected.match.id === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => setSelected({ kind: "played", match: m })}
                      className={`w-full text-left rounded-3xl border-2 px-5 py-4 flex items-center justify-between gap-4 transition-colors cursor-pointer bg-white ${
                        isActive ? "border-primary-500 bg-primary-50/40" : "border-neutral-200 hover:border-primary-400"
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-full bg-neutral-100 text-neutral-600 shrink-0">
                          S{m.semana}
                        </span>
                        <img src={m.homeLogo} alt={m.home} className="w-7 h-7 object-contain shrink-0" />
                        <span className="font-display font-bold text-sm text-neutral-900 truncate">{m.home}</span>
                      </div>

                      <div className="px-4 py-1.5 rounded-2xl bg-neutral-100 text-neutral-900 font-mono font-bold text-base tabular-nums shrink-0">
                        {m.gh ?? "-"} : {m.ga ?? "-"}
                      </div>

                      <div className="flex items-center gap-3 min-w-0 flex-1 justify-end">
                        <span className="font-display font-bold text-sm text-neutral-900 truncate text-right">{m.away}</span>
                        <img src={m.awayLogo} alt={m.away} className="w-7 h-7 object-contain shrink-0" />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Inspector Lateral Sticky */}
        <aside className="lg:col-span-5 lg:sticky lg:top-28">
          {selected && inspector ? (
            <div className="rounded-[2.5rem] border-2 border-neutral-200 bg-white p-7 space-y-6 shadow-sm">
              <div className="flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase tracking-wider text-primary-500">
                  <Swords className="w-4 h-4" aria-hidden="true" />
                  Inspector de Partido
                </span>
                <span className="px-3 py-1 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold">
                  {selected.kind === "played" ? `Semana ${selected.match.semana}` : "Próximo"}
                </span>
              </div>

              <div className="grid grid-cols-3 items-center gap-3 py-4 rounded-3xl bg-primary-50 border border-primary-100 px-4">
                <button
                  type="button"
                  onClick={() => setDrawerTeam(inspector.homeName)}
                  className="flex flex-col items-center text-center gap-2 group cursor-pointer"
                >
                  <img src={getTeamLogo(inspector.homeName)} alt={inspector.homeName} className="w-16 h-16 object-contain transition-transform group-hover:scale-105" />
                  <p className="font-display font-bold text-xs text-neutral-900 group-hover:text-primary-500 leading-tight transition-colors">{inspector.homeName}</p>
                </button>

                <div className="text-center">
                  {selected.kind === "played" ? (
                    <p className="font-mono font-bold text-4xl text-primary-500 tabular-nums">
                      {selected.match.gh ?? "-"} - {selected.match.ga ?? "-"}
                    </p>
                  ) : (
                    <p className="font-display font-bold text-3xl text-primary-500">VS</p>
                  )}
                  <p className="font-mono text-[11px] text-neutral-500 mt-1">
                    {selected.kind === "played" ? selected.match.estado : selected.match.field || "Por confirmar"}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setDrawerTeam(inspector.awayName)}
                  className="flex flex-col items-center text-center gap-2 group cursor-pointer"
                >
                  <img src={getTeamLogo(inspector.awayName)} alt={inspector.awayName} className="w-16 h-16 object-contain transition-transform group-hover:scale-105" />
                  <p className="font-display font-bold text-xs text-neutral-900 group-hover:text-primary-500 leading-tight transition-colors">{inspector.awayName}</p>
                </button>
              </div>

              {/* Comparativa de tabla */}
              <div className="space-y-3">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500">
                  Comparativa en Tabla
                </p>
                {[
                  { label: "Posición", h: inspector.homeRow ? `#${inspector.homeRow.pos}` : "-", a: inspector.awayRow ? `#${inspector.awayRow.pos}` : "-" },
                  { label: "Puntos", h: inspector.homeRow?.pts ?? "-", a: inspector.awayRow?.pts ?? "-" },
                  { label: "Victorias", h: inspector.homeRow?.g ?? "-", a: inspector.awayRow?.g ?? "-" },
                  { label: "Dif. Goles", h: inspector.homeRow?.dg ?? "-", a: inspector.awayRow?.dg ?? "-" },
                ].map((stat) => (
                  <div key={stat.label} className="grid grid-cols-3 items-center py-2 border-b border-neutral-100 text-sm">
                    <span className="font-mono font-bold text-neutral-900 tabular-nums">{stat.h}</span>
                    <span className="text-center text-xs font-semibold text-neutral-500">{stat.label}</span>
                    <span className="font-mono font-bold text-neutral-900 text-right tabular-nums">{stat.a}</span>
                  </div>
                ))}
              </div>

              {/* Historial directo */}
              <div className="space-y-2.5">
                <p className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-1.5">
                  <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                  Historial Directo ({inspector.h2h.length})
                </p>
                {inspector.h2h.length === 0 ? (
                  <p className="text-xs text-neutral-500">Aún no registran enfrentamientos previos en esta temporada.</p>
                ) : (
                  <div className="space-y-2">
                    {inspector.h2h.map((h) => (
                      <div key={h.id} className="flex items-center justify-between text-xs rounded-2xl bg-neutral-50 px-3.5 py-2.5 border border-neutral-200">
                        <span className="font-mono text-neutral-500">Sem {h.semana}</span>
                        <span className="font-display font-bold truncate max-w-[10rem]">{h.home}</span>
                        <span className="font-mono font-bold text-primary-500 tabular-nums">{h.gh}:{h.ga}</span>
                        <span className="font-display font-bold truncate max-w-[10rem] text-right">{h.away}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div className="rounded-[2.5rem] border-2 border-dashed border-neutral-200 p-10 text-center text-neutral-500 text-sm">
              Selecciona cualquier partido de la lista para ver su comparativa detallada.
            </div>
          )}
        </aside>
      </div>
      </div>

      <MatchSheet
        item={mobileSheet}
        onClose={() => setMobileSheet(null)}
        onSelectTeam={(name) => setDrawerTeam(name)}
        standings={allStandings}
        matches={snapshot.matches}
      />

      <TeamDrawer
        teamName={drawerTeam}
        onClose={() => setDrawerTeam(null)}
        standings={allStandings}
        matches={snapshot.matches}
        upcomingMatches={snapshot.upcomingMatches}
      />
    </div>
  );
}

export default function MatchesExplorer() {
  return (
    <LeagueProvider>
      <MatchesExplorerContent />
    </LeagueProvider>
  );
}
