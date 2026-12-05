import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Calendar, ChevronLeft, ChevronRight, Clock, ListChecks, Radio, Trophy } from "lucide-react";
import { cleanTeamName, getTeamLogo } from "@/data/seedData";
import { LeagueProvider, useLeague } from "@/lib/LeagueProvider";
import { formatTime12h } from "@/lib/panamaTime";
import { MatchSheet, type MatchSheetItem } from "./MatchSheet";
import { TeamDrawer } from "./TeamDrawer";

function formatShortDayMonth(dateStr?: string): string {
  if (!dateStr) return "Próximo";
  const m = String(dateStr).match(/^\d{4}-(\d{2})-(\d{2})/);
  if (m) return `${Number(m[2])}/${Number(m[1])}`;
  return dateStr;
}

type ShowcaseTab = "upcoming" | "latest" | "leaders";

function getLogoRingClass(myGoals: number | null, oppGoals: number | null): string {
  if (myGoals === null || oppGoals === null) return "border-2 border-neutral-200";
  if (myGoals > oppGoals) return "border-2 border-emerald-500 ring-2 ring-emerald-500/20";
  if (myGoals < oppGoals) return "border-2 border-rose-500 ring-2 ring-rose-500/15";
  return "border-2 border-amber-400 ring-2 ring-amber-400/20";
}

function HomeHubContent() {
  const { snapshot } = useLeague();
  const [activeTab, setActiveTab] = useState<ShowcaseTab>(
    snapshot.upcomingMatches.length > 0 ? "upcoming" : "latest",
  );
  const [drawerTeam, setDrawerTeam] = useState<string | null>(null);
  const [sheetMatch, setSheetMatch] = useState<MatchSheetItem | null>(null);
  const [selectedLiveIdx, setSelectedLiveIdx] = useState<number>(0);

  const { combo1, combo2, matches, upcomingMatches, teams } = snapshot;
  const allStandings = useMemo(() => [...combo1, ...combo2], [combo1, combo2]);

  useEffect(() => {
    if (upcomingMatches.length === 0 && activeTab === "upcoming") {
      setActiveTab("latest");
    }
  }, [upcomingMatches.length, activeTab]);

  const availableWeeks = useMemo(() => {
    const s = new Set(matches.map((m) => String(m.semana)));
    return Array.from(s).sort((a, b) => Number(a) - Number(b));
  }, [matches]);

  const latestWeekStr = availableWeeks[availableWeeks.length - 1] || "7";
  const [mobileWeek, setMobileWeek] = useState<string>(latestWeekStr);
  useEffect(() => {
    if (latestWeekStr) setMobileWeek(latestWeekStr);
  }, [latestWeekStr]);

  const mobileUpcomingSorted = useMemo(() => {
    return [...upcomingMatches].sort((a, b) => {
      const aLive = a.status === "en_vivo" ? 1 : 0;
      const bLive = b.status === "en_vivo" ? 1 : 0;
      return bLive - aLive;
    });
  }, [upcomingMatches]);

  const mobileWeekMatches = useMemo(
    () => matches.filter((m) => String(m.semana) === String(mobileWeek)),
    [matches, mobileWeek],
  );

  const liveMatches = useMemo(
    () => upcomingMatches.filter((m) => m.status === "en_vivo"),
    [upcomingMatches],
  );

  const featuredMatch = useMemo(() => {
    if (liveMatches.length > 0) {
      return liveMatches[selectedLiveIdx] || liveMatches[0];
    }
    return upcomingMatches[0] || null;
  }, [liveMatches, selectedLiveIdx, upcomingMatches]);

  const isFeaturedLive = Boolean(featuredMatch && featuredMatch.status === "en_vivo");

  const latestFinishedMatch = useMemo(() => {
    if (matches.length === 0) return null;
    const sorted = [...matches].sort(
      (a, b) => Number(b.semana) - Number(a.semana) || b.id - a.id,
    );
    return sorted.find((m) => m.gh !== null && m.ga !== null) || sorted[0];
  }, [matches]);

  const heroHomeName = featuredMatch
    ? cleanTeamName(featuredMatch.home)
    : latestFinishedMatch
      ? cleanTeamName(latestFinishedMatch.home)
      : "";
  const heroAwayName = featuredMatch
    ? cleanTeamName(featuredMatch.away)
    : latestFinishedMatch
      ? cleanTeamName(latestFinishedMatch.away)
      : "";

  const homeRow = useMemo(
    () => allStandings.find((r) => cleanTeamName(r.name) === heroHomeName),
    [allStandings, heroHomeName],
  );
  const awayRow = useMemo(
    () => allStandings.find((r) => cleanTeamName(r.name) === heroAwayName),
    [allStandings, heroAwayName],
  );

  const latestWeek = matches.reduce((max, m) => Math.max(max, Number(m.semana) || 0), 0);
  const latestMatches = matches.filter((m) => Number(m.semana) === latestWeek).slice(0, 6);

  return (
    <div className="w-full">
      {/* =================================================================== */}
      {/* VISTA DE APLICACIÓN NATIVA (MÓVIL, TABLET Y HORIZONTAL < 1024px)    */}
      {/* =================================================================== */}
      <div className="lg:hidden w-full pb-4">
        {/* 1. Carrusel inmediato de En Vivo y Próximos Partidos */}
        {mobileUpcomingSorted.length > 0 && (
          <section className="pt-3 pb-3">
            <div className="px-4 mb-2.5 flex items-center justify-between">
              <h2 className="font-display font-bold text-[15px] text-neutral-900 flex items-center gap-2">
                <span>En Vivo y Próximos</span>
                <span className="font-mono text-xs text-neutral-400">({mobileUpcomingSorted.length})</span>
              </h2>
              {liveMatches.length > 0 && (
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-mono text-[10px] font-bold uppercase">
                  <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                  {liveMatches.length} En Vivo
                </span>
              )}
            </div>

            <div className="w-full overflow-x-auto no-scrollbar">
              <div className="inline-flex gap-3 px-4 py-1 min-w-full">
                {mobileUpcomingSorted.map((card, idx) => {
                  const isLive = card.status === "en_vivo";
                  const isAccent = !isLive && idx % 2 === 0;
                  const hClean = cleanTeamName(card.home);
                  const aClean = cleanTeamName(card.away);

                  return (
                    <button
                      key={card.id}
                      type="button"
                      onClick={() => setSheetMatch({ kind: "upcoming", match: card })}
                      className={`w-[164px] sm:w-[184px] h-[186px] rounded-[26px] p-4 flex flex-col justify-between shrink-0 text-left select-none active:scale-[0.97] transition-transform cursor-pointer relative overflow-hidden ${
                        isLive
                          ? "bg-gradient-to-br from-emerald-950 via-emerald-900 to-neutral-950 text-white border-2 border-emerald-400 shadow-lg"
                          : isAccent
                            ? "bg-primary-500 text-white shadow-sm"
                            : "bg-neutral-100 border border-neutral-200/90 text-neutral-900"
                      }`}
                    >
                      <div className="flex items-center justify-between w-full">
                        <span
                          className={`font-mono text-[10px] font-bold px-2.5 py-0.5 rounded-full ${
                            isLive
                              ? "bg-emerald-500 text-white uppercase"
                              : isAccent
                                ? "bg-white text-primary-500"
                                : "bg-neutral-900 text-white"
                          }`}
                        >
                          {isLive ? "En Vivo" : formatShortDayMonth(card.date)}
                        </span>
                        <span
                          className={`font-mono text-[10px] font-semibold ${
                            isLive
                              ? "text-emerald-300"
                              : isAccent
                                ? "text-white/85"
                                : "text-neutral-500"
                          }`}
                        >
                          {isLive ? "●" : formatTime12h(card.time) === "Por definir" ? "" : formatTime12h(card.time)}
                        </span>
                      </div>

                      <div className="flex items-center justify-center gap-2.5 my-auto">
                        <div className="w-11 h-11 rounded-full bg-white p-1.5 shadow-xs flex items-center justify-center shrink-0">
                          <img src={getTeamLogo(hClean)} alt={hClean} className="w-full h-full object-contain" />
                        </div>
                        <div className="w-11 h-11 rounded-full bg-white p-1.5 shadow-xs flex items-center justify-center shrink-0">
                          <img src={getTeamLogo(aClean)} alt={aClean} className="w-full h-full object-contain" />
                        </div>
                      </div>

                      <div className="space-y-1 w-full text-[11.5px] font-display font-bold">
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">{hClean}</span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            {isLive ? (card.gh ?? 0) : "-"}
                          </span>
                        </div>
                        <div className="flex items-center justify-between gap-1">
                          <span className="truncate">{aClean}</span>
                          <span className="font-mono font-bold tabular-nums shrink-0">
                            {isLive ? (card.ga ?? 0) : "-"}
                          </span>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          </section>
        )}

        {/* 2. Selector compacto de Semana (< Semana 7 >) */}
        <section className="px-4 pt-1 pb-2">
          <div className="flex items-center justify-between rounded-2xl bg-neutral-50 border border-neutral-200/80 px-2 py-1.5">
            <button
              type="button"
              disabled={availableWeeks.indexOf(mobileWeek) <= 0}
              onClick={() => {
                const i = availableWeeks.indexOf(mobileWeek);
                if (i > 0) setMobileWeek(availableWeeks[i - 1]);
              }}
              aria-label="Semana anterior"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-600 disabled:opacity-25 active:scale-90 transition-transform cursor-pointer"
            >
              <ChevronLeft className="w-5 h-5" aria-hidden="true" />
            </button>

            <span className="font-display font-bold text-sm text-neutral-900 flex items-center gap-1.5">
              <Calendar className="w-4 h-4 text-primary-500" aria-hidden="true" />
              <span>
                Semana {mobileWeek} {mobileWeek === latestWeekStr ? "(Última)" : ""}
              </span>
            </span>

            <button
              type="button"
              disabled={availableWeeks.indexOf(mobileWeek) >= availableWeeks.length - 1}
              onClick={() => {
                const i = availableWeeks.indexOf(mobileWeek);
                if (i < availableWeeks.length - 1) setMobileWeek(availableWeeks[i + 1]);
              }}
              aria-label="Semana siguiente"
              className="w-8 h-8 rounded-xl flex items-center justify-center text-neutral-600 disabled:opacity-25 active:scale-90 transition-transform cursor-pointer"
            >
              <ChevronRight className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </section>

        {/* 3. Resultados compactos de la semana (1 col en vertical, 2 cols en tablet y horizontal!) */}
        <section className="px-4 pt-1 grid grid-cols-1 sm:grid-cols-2 landscape-grid-2 gap-2">
          {mobileWeekMatches.map((m) => {
            const hasScore = m.gh !== null && m.ga !== null;
            const subtitle = m.isForfait
              ? "Forfait"
              : !hasScore
                ? "Indefinido"
                : Number(m.gh) > Number(m.ga)
                  ? `Ganó ${m.home}`
                  : Number(m.ga) > Number(m.gh)
                    ? `Ganó ${m.away}`
                    : `Empate ${m.gh} - ${m.ga}`;

            return (
              <button
                key={m.id}
                type="button"
                onClick={() => setSheetMatch({ kind: "played", match: m })}
                className="w-full text-left flex items-center justify-between gap-2.5 p-3 rounded-2xl border border-neutral-200/80 bg-white active:scale-[0.985] transition-transform cursor-pointer"
              >
                <div className="flex items-center gap-2.5 min-w-0 flex-1">
                  <div className="flex items-center -space-x-2 shrink-0">
                    <div className={`w-8 h-8 rounded-full bg-white p-1 z-10 flex items-center justify-center ${getLogoRingClass(m.gh, m.ga)}`}>
                      <img src={m.homeLogo} alt={m.home} className="w-full h-full object-contain" />
                    </div>
                    <div className={`w-8 h-8 rounded-full bg-white p-1 z-0 flex items-center justify-center ${getLogoRingClass(m.ga, m.gh)}`}>
                      <img src={m.awayLogo} alt={m.away} className="w-full h-full object-contain" />
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-display font-bold text-xs text-neutral-900 truncate">
                      {m.home} vs {m.away}
                    </p>
                    <p className="text-[11px] text-neutral-500 truncate">{subtitle}</p>
                  </div>
                </div>

                <span className="px-2.5 py-1 rounded-xl bg-neutral-100 text-neutral-900 font-mono font-bold text-xs tabular-nums shrink-0">
                  {hasScore ? `${m.gh} - ${m.ga}` : "- : -"}
                </span>
              </button>
            );
          })}
        </section>

        {/* 4. Tira compacta de clubes para ver fichas rápidas */}
        <section className="pt-5">
          <p className="px-4 mb-2 font-mono text-[10px] font-bold uppercase tracking-wider text-neutral-400">
            Clubes · Toca para ver ficha
          </p>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar px-4 py-0.5">
            {teams.map((team) => (
              <button
                key={team.name}
                type="button"
                onClick={() => setDrawerTeam(team.name)}
                className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-neutral-50 border border-neutral-200 shrink-0 active:scale-95 transition-transform cursor-pointer"
              >
                <img src={team.logo} alt={team.name} className="w-5 h-5 object-contain" />
                <span className="font-display font-bold text-xs text-neutral-800">{team.name}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      {/* =================================================================== */}
      {/* VISTA EDITORIAL COMPLETA DE ESCRITORIO (EXCLUSIVA PC >= 1024px)     */}
      {/* =================================================================== */}
      <div className="hidden lg:block">
      {/* 1. HERO EDITORIAL UTP CRV + MARCADOR EN VIVO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 pt-6 md:pt-12 pb-10 md:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          <div className="lg:col-span-6 space-y-5 md:space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-primary-100 text-primary-500 font-mono text-[11px] sm:text-xs font-bold uppercase tracking-wider">
              <span>UTP · Centro Regional de Veraguas</span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-5xl xl:text-7xl text-neutral-900 leading-[0.98] tracking-tight">
              Liga CRV <span className="text-primary-500">Fútbol Universitario</span>
            </h1>

            <p className="text-base sm:text-lg xl:text-xl text-neutral-600 leading-relaxed max-w-xl">
              Sigue los partidos en vivo, las tablas oficiales del Combo 1 y Combo 2, los resultados de cada jornada y participa en la quiniela estudiantil.
            </p>

            <div className="flex flex-wrap items-center gap-3 sm:gap-4 pt-1">
              <a href="/matches" className="extera-button text-base sm:text-lg px-6 py-3 sm:px-7 sm:py-3.5">
                <span>Explorar Partidos</span>
                <ArrowRight className="w-4 h-4 sm:w-5 sm:h-5" aria-hidden="true" />
              </a>
              <a
                href="/quiniela"
                className="inline-flex items-center gap-2 px-6 py-3 sm:px-7 sm:py-3.5 rounded-full border-2 border-neutral-200 hover:border-primary-500 hover:text-primary-500 font-display font-bold text-base sm:text-lg text-neutral-800 transition-colors active:scale-95"
              >
                <span>Jugar Quiniela</span>
              </a>
            </div>

            <div className="grid grid-cols-3 gap-2.5 sm:gap-4 pt-1 max-w-lg">
              <div className="rounded-2xl sm:rounded-3xl bg-neutral-50 border border-neutral-200 p-3 sm:p-4">
                <p className="font-mono text-xl sm:text-2xl font-bold text-primary-500 tabular-nums">{teams.length}</p>
                <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 mt-0.5">Equipos</p>
              </div>
              <div className="rounded-2xl sm:rounded-3xl bg-neutral-50 border border-neutral-200 p-3 sm:p-4">
                <p className="font-mono text-xl sm:text-2xl font-bold text-neutral-900 tabular-nums">{matches.length}</p>
                <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 mt-0.5">Jugados</p>
              </div>
              <div className="rounded-2xl sm:rounded-3xl bg-neutral-50 border border-neutral-200 p-3 sm:p-4">
                <p className="font-mono text-xl sm:text-2xl font-bold text-neutral-900 tabular-nums">{upcomingMatches.length}</p>
                <p className="text-[11px] sm:text-xs font-semibold text-neutral-500 mt-0.5">Cartelera</p>
              </div>
            </div>
          </div>

          {/* Tarjeta principal: Partido EN VIVO, Próximo Oficial o Último Resultado */}
          <div className="lg:col-span-6">
            {featuredMatch ? (
              <div className="rounded-[2.5rem] border-2 border-neutral-200 bg-white p-7 md:p-8 shadow-xl space-y-6 anim-reveal">
                {/* Cabecera del marcador */}
                <div className="flex flex-wrap items-center justify-between gap-3">
                  {isFeaturedLive ? (
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-500 text-white font-mono text-xs font-bold uppercase tracking-wider">
                      <Radio className="w-3.5 h-3.5 animate-pulse" aria-hidden="true" />
                      <span>En Vivo Ahora</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold uppercase tracking-wider">
                      <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Próximo Partido Oficial</span>
                    </span>
                  )}

                  <span className="font-mono text-xs font-semibold text-neutral-500">
                    {featuredMatch.date || "Fecha por definir"}
                    {featuredMatch.time ? ` · ${formatTime12h(featuredMatch.time)}` : ""}
                  </span>
                </div>

                {/* Selector si hay varios partidos en vivo */}
                {liveMatches.length > 1 && (
                  <div className="flex flex-wrap gap-2">
                    {liveMatches.map((lm, i) => (
                      <button
                        key={lm.id}
                        type="button"
                        onClick={() => setSelectedLiveIdx(i)}
                        className={`px-3 py-1 rounded-full font-mono text-xs font-bold cursor-pointer transition-colors ${
                          selectedLiveIdx === i
                            ? "bg-primary-500 text-white"
                            : "bg-neutral-100 text-neutral-600 hover:text-primary-500"
                        }`}
                      >
                        En Vivo #{i + 1}
                      </button>
                    ))}
                  </div>
                )}

                {/* Marcador central con logos perfectamente alineados */}
                <div className="rounded-[2rem] bg-primary-50 border border-primary-100 px-5 py-7 grid grid-cols-3 items-start gap-4">
                  <button
                    type="button"
                    onClick={() => setDrawerTeam(heroHomeName)}
                    className="flex flex-col items-center text-center gap-3 group cursor-pointer"
                  >
                    <div className={`w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-white p-3 shadow-xs flex items-center justify-center transition-all group-hover:-translate-y-1 ${isFeaturedLive ? getLogoRingClass(featuredMatch.gh ?? 0, featuredMatch.ga ?? 0) : "border-2 border-neutral-200 group-hover:border-primary-500"}`}>
                      <img
                        src={getTeamLogo(heroHomeName)}
                        alt={heroHomeName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-h-[3.25rem] flex flex-col items-center justify-start">
                      <p className="font-display font-bold text-sm md:text-base text-neutral-900 group-hover:text-primary-500 leading-snug transition-colors">
                        {heroHomeName}
                      </p>
                      {homeRow && (
                        <p className="font-mono text-[11px] text-neutral-500 mt-1 tabular-nums">
                          #{homeRow.pos} · {homeRow.pts} pts
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-col items-center justify-center text-center pt-5 md:pt-7">
                    {isFeaturedLive ? (
                      <>
                        <div className="font-mono font-bold text-5xl md:text-6xl text-primary-500 tabular-nums tracking-tight leading-none">
                          {featuredMatch.gh ?? 0}
                          <span className="mx-1.5 opacity-40">:</span>
                          {featuredMatch.ga ?? 0}
                        </div>
                        <span className="mt-2 font-mono text-[11px] uppercase tracking-widest text-primary-500 font-bold">
                          En directo
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="font-display font-bold text-4xl md:text-5xl text-primary-500 leading-none">
                          VS
                        </span>
                        <span className="mt-2 font-mono text-[11px] uppercase tracking-widest text-neutral-500">
                          Por comenzar
                        </span>
                      </>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerTeam(heroAwayName)}
                    className="flex flex-col items-center text-center gap-3 group cursor-pointer"
                  >
                    <div className={`w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-white p-3 shadow-xs flex items-center justify-center transition-all group-hover:-translate-y-1 ${isFeaturedLive ? getLogoRingClass(featuredMatch.ga ?? 0, featuredMatch.gh ?? 0) : "border-2 border-neutral-200 group-hover:border-primary-500"}`}>
                      <img
                        src={getTeamLogo(heroAwayName)}
                        alt={heroAwayName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-h-[3.25rem] flex flex-col items-center justify-start">
                      <p className="font-display font-bold text-sm md:text-base text-neutral-900 group-hover:text-primary-500 leading-snug transition-colors">
                        {heroAwayName}
                      </p>
                      {awayRow && (
                        <p className="font-mono text-[11px] text-neutral-500 mt-1 tabular-nums">
                          #{awayRow.pos} · {awayRow.pts} pts
                        </p>
                      )}
                    </div>
                  </button>
                </div>

                {/* Pie de tarjeta con acciones limpias */}
                <div className="grid grid-cols-2 gap-3">
                  <a
                    href="/standings"
                    className="rounded-2xl bg-neutral-50 border border-neutral-200 py-3 px-4 text-center text-sm font-display font-bold text-neutral-900 hover:text-primary-500 hover:border-primary-400 transition-colors"
                  >
                    Ver Tablas
                  </a>
                  <a
                    href="/quiniela"
                    className="rounded-2xl bg-primary-500 py-3 px-4 text-center text-sm font-display font-bold text-white hover:bg-primary-400 transition-colors"
                  >
                    Pronosticar Jornada
                  </a>
                </div>
              </div>
            ) : latestFinishedMatch ? (
              <div className="rounded-[2.5rem] border-2 border-neutral-200 bg-white p-7 md:p-8 shadow-xl space-y-6 anim-reveal">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold uppercase tracking-wider">
                    <span>Último Resultado · Jornada {latestFinishedMatch.semana}</span>
                  </span>
                  <span className="font-mono text-xs font-semibold text-neutral-500">
                    {latestFinishedMatch.estado}
                  </span>
                </div>

                <div className="rounded-[2rem] bg-neutral-50 border border-neutral-200/80 px-5 py-7 grid grid-cols-3 items-start gap-4">
                  <button
                    type="button"
                    onClick={() => setDrawerTeam(heroHomeName)}
                    className="flex flex-col items-center text-center gap-3 group cursor-pointer"
                  >
                    <div className={`w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-white p-3 shadow-xs flex items-center justify-center transition-all group-hover:-translate-y-1 ${getLogoRingClass(latestFinishedMatch.gh, latestFinishedMatch.ga)}`}>
                      <img
                        src={getTeamLogo(heroHomeName)}
                        alt={heroHomeName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-h-[3.25rem] flex flex-col items-center justify-start">
                      <p className="font-display font-bold text-sm md:text-base text-neutral-900 group-hover:text-primary-500 leading-snug transition-colors">
                        {heroHomeName}
                      </p>
                      {homeRow && (
                        <p className="font-mono text-[11px] text-neutral-500 mt-1 tabular-nums">
                          #{homeRow.pos} · {homeRow.pts} pts
                        </p>
                      )}
                    </div>
                  </button>

                  <div className="flex flex-col items-center justify-center text-center pt-5 md:pt-7">
                    <div className="font-mono font-bold text-5xl md:text-6xl text-neutral-900 tabular-nums tracking-tight leading-none">
                      {latestFinishedMatch.gh ?? "-"}
                      <span className="mx-1.5 opacity-35">:</span>
                      {latestFinishedMatch.ga ?? "-"}
                    </div>
                    <span className="mt-2 font-mono text-[11px] uppercase tracking-widest text-neutral-500 font-bold">
                      {latestFinishedMatch.isForfait ? "Forfait" : "Finalizado"}
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => setDrawerTeam(heroAwayName)}
                    className="flex flex-col items-center text-center gap-3 group cursor-pointer"
                  >
                    <div className={`w-20 h-20 md:w-24 md:h-24 rounded-3xl bg-white p-3 shadow-xs flex items-center justify-center transition-all group-hover:-translate-y-1 ${getLogoRingClass(latestFinishedMatch.ga, latestFinishedMatch.gh)}`}>
                      <img
                        src={getTeamLogo(heroAwayName)}
                        alt={heroAwayName}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-h-[3.25rem] flex flex-col items-center justify-start">
                      <p className="font-display font-bold text-sm md:text-base text-neutral-900 group-hover:text-primary-500 leading-snug transition-colors">
                        {heroAwayName}
                      </p>
                      {awayRow && (
                        <p className="font-mono text-[11px] text-neutral-500 mt-1 tabular-nums">
                          #{awayRow.pos} · {awayRow.pts} pts
                        </p>
                      )}
                    </div>
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <a
                    href="/standings"
                    className="rounded-2xl bg-neutral-50 border border-neutral-200 py-3 px-4 text-center text-sm font-display font-bold text-neutral-900 hover:text-primary-500 hover:border-primary-400 transition-colors"
                  >
                    Ver Tablas
                  </a>
                  <a
                    href="/matches"
                    className="rounded-2xl bg-primary-500 py-3 px-4 text-center text-sm font-display font-bold text-white hover:bg-primary-400 transition-colors"
                  >
                    Resultados Sem. {latestWeek}
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-[2.5rem] border-2 border-neutral-200 bg-white p-10 text-center space-y-3">
                <p className="font-display font-bold text-2xl text-neutral-900">Sin partidos programados</p>
                <p className="text-sm text-neutral-500">Consulta los resultados anteriores o las tablas de posiciones.</p>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. MARQUEE INFINITO DE LOS 19 CLUBES (solo logo y nombre) */}
      <section className="w-full overflow-hidden border-y border-neutral-100 py-5 bg-neutral-50/70" aria-label="Equipos participantes">
        <div className="extera-marquee-track gap-5 items-center">
          {[...teams, ...teams].map((team, idx) => (
            <button
              key={`${team.name}-${idx}`}
              type="button"
              onClick={() => setDrawerTeam(team.name)}
              className="inline-flex items-center gap-3 px-5 py-2.5 rounded-full bg-white border border-neutral-200 hover:border-primary-500 hover:-translate-y-0.5 transition-all shrink-0 shadow-xs cursor-pointer"
            >
              <img src={team.logo} alt={team.name} className="w-7 h-7 object-contain" />
              <span className="font-display font-bold text-sm text-neutral-900">{team.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 3. BLOQUE INVERTIDO .about-showcase CON TABS EN VIVO */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 mt-12 md:mt-20">
        <div className="about-showcase rounded-[2rem] md:rounded-[3rem] px-5 sm:px-8 lg:px-14 py-8 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-7 lg:gap-10 items-center">
          <div className="lg:col-span-5 space-y-5">
            <span className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold">
              Temporada Oficial · Semana {latestWeek}
            </span>
            <h2 className="font-display font-bold text-4xl xl:text-5xl leading-tight">
              Pulso directo de la liga en una sola vista.
            </h2>
            <p className="text-base opacity-75 leading-relaxed">
              Cambia entre la cartelera próxima, los últimos marcadores cerrados y los cuatro mejores de cada combo sin recargar la página.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <a
                href="/standings"
                className="px-6 py-3 rounded-full bg-primary-500 hover:bg-primary-400 text-white font-display font-bold text-sm transition-all active:scale-95"
              >
                Tabla Completa
              </a>
              <a
                href="/matches"
                className="px-6 py-3 rounded-full border-2 border-neutral-200 bg-white hover:border-primary-500 hover:text-primary-500 text-neutral-800 font-display font-bold text-sm transition-all active:scale-95"
              >
                Ver Calendario
              </a>
            </div>
          </div>

          <div className="lg:col-span-7">
            <div className="about-panel rounded-[1.5rem] md:rounded-[2rem] p-4 sm:p-6 shadow-xl space-y-5">
              <div className="flex flex-nowrap sm:flex-wrap overflow-x-auto no-scrollbar gap-2 pb-0.5" role="tablist" aria-label="Vistas rápidas de la liga">
                {[
                  ...(upcomingMatches.length > 0
                    ? [{ id: "upcoming" as const, label: "Próxima Jornada" }]
                    : []),
                  { id: "latest" as const, label: `Resultados Sem. ${latestWeek}` },
                  { id: "leaders" as const, label: "Top 4 por Combo" },
                ].map((tab) => {
                  const selected = activeTab === tab.id;
                  return (
                    <button
                      key={tab.id}
                      type="button"
                      role="tab"
                      aria-selected={selected}
                      onClick={() => setActiveTab(tab.id)}
                      className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-xs sm:text-sm font-display font-bold transition-colors cursor-pointer ${
                        selected ? "bg-primary-500 text-white" : "about-tab-idle hover:text-primary-500"
                      }`}
                    >
                      {tab.label}
                    </button>
                  );
                })}
              </div>

              <div className="min-h-[19.5rem] flex flex-col justify-between">
                {activeTab === "upcoming" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 anim-panel">
                    {upcomingMatches.slice(0, 6).map((up) => (
                      <div
                        key={up.id}
                        className={`rounded-2xl border p-4 flex flex-col gap-2 transition-colors ${
                          up.status === "en_vivo"
                            ? "border-primary-500 bg-primary-50/40"
                            : "border-neutral-200 hover:border-primary-400"
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono about-panel-muted">
                          <span>{up.status === "en_vivo" ? "● EN VIVO" : up.date || "Por definir"}</span>
                          <span>{up.status === "en_vivo" ? `${up.gh ?? 0} : ${up.ga ?? 0}` : formatTime12h(up.time)}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={getTeamLogo(up.home)} alt={up.home} className="w-6 h-6 object-contain shrink-0" />
                            <span className="font-display font-bold text-xs truncate">{up.home}</span>
                          </div>
                          <span className="font-mono text-xs font-bold text-primary-500">vs</span>
                          <div className="flex items-center gap-2 min-w-0 justify-end">
                            <span className="font-display font-bold text-xs truncate text-right">{up.away}</span>
                            <img src={getTeamLogo(up.away)} alt={up.away} className="w-6 h-6 object-contain shrink-0" />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "latest" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 anim-panel">
                    {latestMatches.map((m) => (
                      <div
                        key={m.id}
                        className="rounded-2xl border border-neutral-200 p-4 flex flex-col justify-between gap-2"
                      >
                        <div className="flex items-center justify-between text-[11px] font-mono about-panel-muted">
                          <span>Semana {m.semana}</span>
                          <span>{m.estado}</span>
                        </div>
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            <div className={`w-8 h-8 rounded-full bg-white p-1 shrink-0 flex items-center justify-center ${getLogoRingClass(m.gh, m.ga)}`}>
                              <img src={m.homeLogo} alt={m.home} className="w-full h-full object-contain" />
                            </div>
                            <span className="font-display font-bold text-xs truncate">{m.home}</span>
                          </div>
                          <div className="px-3 py-0.5 rounded-xl bg-neutral-100 text-neutral-900 font-mono font-bold text-xs tabular-nums shrink-0">
                            {m.gh ?? "-"} : {m.ga ?? "-"}
                          </div>
                          <div className="flex items-center gap-2 min-w-0 flex-1 justify-end">
                            <span className="font-display font-bold text-xs truncate text-right">{m.away}</span>
                            <div className={`w-8 h-8 rounded-full bg-white p-1 shrink-0 flex items-center justify-center ${getLogoRingClass(m.ga, m.gh)}`}>
                              <img src={m.awayLogo} alt={m.away} className="w-full h-full object-contain" />
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}

                {activeTab === "leaders" && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 anim-panel h-full">
                    {[
                      { title: "Combo 1 · Top 4", rows: combo1.slice(0, 4) },
                      { title: "Combo 2 · Top 4", rows: combo2.slice(0, 4) },
                    ].map((group) => (
                      <div key={group.title} className="rounded-2xl border border-neutral-200 p-5 flex flex-col justify-between gap-3">
                        <p className="font-mono text-xs font-bold uppercase tracking-wider text-primary-500">
                          {group.title}
                        </p>
                        <div className="space-y-3">
                          {group.rows.map((row) => (
                            <button
                              key={row.name}
                              type="button"
                              onClick={() => setDrawerTeam(row.name)}
                              className="w-full flex items-center justify-between gap-2 text-xs py-1.5 px-2.5 -mx-2 rounded-xl hover:bg-primary-50 transition-colors cursor-pointer"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                <span className="font-mono font-bold w-4 text-primary-500 tabular-nums">{row.pos}</span>
                                <img src={row.logo} alt={row.name} className="w-6 h-6 object-contain shrink-0" />
                                <span className="font-display font-bold truncate">{row.name}</span>
                              </div>
                              <span className="font-mono font-bold tabular-nums">{row.pts} pts</span>
                            </button>
                          ))}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 4. BENTO GRID EDITORIAL PC */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 mt-10 md:mt-16 grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
        <a
          href="/standings"
          className="group rounded-[2rem] border-2 border-neutral-200 hover:border-primary-500 hover:-translate-y-1 bg-white p-8 flex flex-col justify-between gap-6 transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-500 flex items-center justify-center">
            <Trophy className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-2xl text-neutral-900 group-hover:text-primary-500 transition-colors">
              Tablas Combo 1 y 2
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Clasificación completa con diferencia de goles, racha de los últimos 5 juegos y zona de clasificación.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-primary-500 inline-flex items-center gap-1">
            Abrir posiciones <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </a>

        <a
          href="/matches"
          className="group rounded-[2rem] border-2 border-neutral-200 hover:border-primary-500 hover:-translate-y-1 bg-white p-8 flex flex-col justify-between gap-6 transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-500 flex items-center justify-center">
            <Calendar className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-2xl text-neutral-900 group-hover:text-primary-500 transition-colors">
              Explorador de Partidos
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Filtra por semana o combo y compara estadísticas frente a frente en el inspector lateral.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-primary-500 inline-flex items-center gap-1">
            Ver jornadas <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </a>

        <a
          href="/quiniela"
          className="group rounded-[2rem] border-2 border-neutral-200 hover:border-primary-500 hover:-translate-y-1 bg-white p-8 flex flex-col justify-between gap-6 transition-all"
        >
          <div className="w-12 h-12 rounded-2xl bg-primary-100 text-primary-500 flex items-center justify-center">
            <ListChecks className="w-6 h-6" aria-hidden="true" />
          </div>
          <div className="space-y-2">
            <h3 className="font-display font-bold text-2xl text-neutral-900 group-hover:text-primary-500 transition-colors">
              Quiniela Oficial
            </h3>
            <p className="text-sm text-neutral-600 leading-relaxed">
              Pronostica los marcadores de la próxima jornada, acumula puntos exactos y compite con tu cuenta.
            </p>
          </div>
          <span className="font-mono text-xs font-bold text-primary-500 inline-flex items-center gap-1">
            Participar ahora <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </span>
        </a>
      </section>
      </div>

      <MatchSheet
        item={sheetMatch}
        onClose={() => setSheetMatch(null)}
        onSelectTeam={(name) => setDrawerTeam(name)}
        standings={allStandings}
        matches={matches}
      />

      <TeamDrawer
        teamName={drawerTeam}
        onClose={() => setDrawerTeam(null)}
        standings={allStandings}
        matches={matches}
        upcomingMatches={upcomingMatches}
      />
    </div>
  );
}

export default function HomeHub() {
  return (
    <LeagueProvider>
      <HomeHubContent />
    </LeagueProvider>
  );
}
