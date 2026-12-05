import { useEffect, useMemo, useState } from "react";
import { Drawer } from "vaul";
import { Calendar, Flame, Trophy, X } from "lucide-react";
import { cleanTeamName, getTeamLogo, type LeagueMatch, type StandingRow, type UpcomingMatch } from "@/data/seedData";
import { calculateTeamChances } from "@/lib/chancesCalculator";
import { formatTime12h } from "@/lib/panamaTime";

interface TeamDrawerProps {
  teamName: string | null;
  onClose: () => void;
  standings: StandingRow[];
  matches: LeagueMatch[];
  upcomingMatches: UpcomingMatch[];
}

export function TeamDrawer({
  teamName,
  onClose,
  standings,
  matches,
  upcomingMatches,
}: TeamDrawerProps) {
  const isOpen = Boolean(teamName);
  // Mantiene el último equipo montado mientras Vaul ejecuta la animación de cierre suave
  const [displayedTeam, setDisplayedTeam] = useState<string | null>(teamName);
  const [showStatusHint, setShowStatusHint] = useState<boolean>(false);

  useEffect(() => {
    if (teamName) {
      setDisplayedTeam(teamName);
      setShowStatusHint(false);
    }
  }, [teamName]);

  const cleanName = displayedTeam ? cleanTeamName(displayedTeam) : null;

  const teamRow = useMemo(
    () => (cleanName ? standings.find((r) => cleanTeamName(r.name) === cleanName) || null : null),
    [cleanName, standings],
  );

  const chances = useMemo(
    () => (cleanName ? calculateTeamChances(cleanName, matches) : null),
    [cleanName, matches],
  );

  const teamMatches = useMemo(() => {
    if (!cleanName) return [];
    return matches
      .filter((m) => cleanTeamName(m.home) === cleanName || cleanTeamName(m.away) === cleanName)
      .sort((a, b) => Number(b.semana) - Number(a.semana) || b.id - a.id);
  }, [cleanName, matches]);

  const nextFixtures = useMemo(() => {
    if (!cleanName) return [];
    return upcomingMatches.filter(
      (u) => cleanTeamName(u.home) === cleanName || cleanTeamName(u.away) === cleanName,
    );
  }, [cleanName, upcomingMatches]);

  const statusPillStyle =
    chances?.status === "qualified"
      ? "bg-emerald-600 text-white hover:bg-emerald-500"
      : chances?.status === "eliminated"
        ? "bg-rose-600 text-white hover:bg-rose-500"
        : "bg-amber-400 text-neutral-950 hover:bg-amber-300";

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onAnimationEnd={(open) => {
        if (!open) {
          setDisplayedTeam(null);
          setShowStatusHint(false);
        }
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] vaul-overlay" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-4xl rounded-t-[2.5rem] border-t-2 border-x-2 border-neutral-200 bg-white text-neutral-900 shadow-2xl outline-none max-h-[86vh] flex flex-col vaul-sheet">
          {/* Handle superior estilo Vaul */}
          <div className="pt-4 pb-2 flex justify-center shrink-0">
            <div className="w-14 h-1.5 rounded-full bg-neutral-300" aria-hidden="true" />
          </div>

          {cleanName && (
            <div className="px-4 sm:px-6 md:px-10 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] pt-2 overflow-y-auto flex-1 space-y-5 sm:space-y-6">
              {/* Cabecera del club */}
              <div className="flex items-start justify-between gap-3 sm:gap-4 pb-4 sm:pb-5 border-b border-neutral-100">
                <div className="flex items-center gap-3 sm:gap-4 min-w-0">
                  <div className="w-13 h-13 sm:w-16 sm:h-16 rounded-2xl sm:rounded-3xl bg-primary-50 border-2 border-primary-100 p-2 sm:p-2.5 flex items-center justify-center shrink-0">
                    <img
                      src={teamRow?.logo || getTeamLogo(cleanName)}
                      alt={cleanName}
                      className="w-full h-full object-contain"
                    />
                  </div>
                  <div className="min-w-0 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-3 py-0.5 rounded-full bg-primary-100 text-primary-500 font-mono text-xs font-bold">
                        {teamRow?.combo || "Liga CRV"}
                      </span>

                      {teamRow && chances && (
                        <div className="inline-flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setShowStatusHint((prev) => !prev)}
                            aria-expanded={showStatusHint}
                            className={`inline-flex items-center px-3.5 py-0.5 rounded-full font-mono text-xs font-bold tabular-nums transition-colors cursor-pointer ${statusPillStyle}`}
                          >
                            Posición #{teamRow.pos}
                          </button>

                          {showStatusHint && (
                            <span className="anim-slide-right inline-flex items-center px-3.5 py-0.5 rounded-full bg-neutral-100 border border-neutral-200 text-neutral-800 text-xs font-medium">
                              {chances.explanation}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <Drawer.Title className="font-display font-bold text-2xl sm:text-3xl text-neutral-900 leading-tight truncate">
                      {cleanName}
                    </Drawer.Title>
                    <Drawer.Description className="sr-only">
                      Información y partidos de {cleanName}
                    </Drawer.Description>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Cerrar detalle del equipo"
                  className="w-10 h-10 rounded-full border-2 border-neutral-200 hover:border-primary-500 hover:text-primary-500 flex items-center justify-center transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>

              {/* Métricas claras y sencillas (sin jerga técnica innecesaria) */}
              {teamRow && (
                <div className="grid grid-cols-5 gap-1.5 sm:gap-3">
                  {[
                    { label: "Puntos", value: teamRow.pts, accent: true },
                    { label: "Jugados", value: teamRow.pj },
                    { label: "Ganados", value: teamRow.g },
                    { label: "Empates", value: teamRow.e },
                    { label: "Perdidos", value: teamRow.p },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className={`rounded-2xl px-1.5 py-2.5 sm:p-3.5 text-center border ${
                        m.accent
                          ? "bg-primary-100 border-primary-200 text-primary-500"
                          : "bg-neutral-50 border-neutral-200 text-neutral-900"
                      }`}
                    >
                      <p className="font-mono text-lg sm:text-2xl font-bold tabular-nums">{m.value}</p>
                      <p className="font-display text-[10px] sm:text-xs font-bold opacity-75 mt-0.5 truncate">{m.label}</p>
                    </div>
                  ))}
                </div>
              )}

              {/* Racha reciente */}
              {teamRow && teamRow.form.length > 0 && (
                <div className="flex items-center justify-between gap-4 rounded-2xl bg-neutral-50 border border-neutral-200 px-5 py-3.5">
                  <span className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500 inline-flex items-center gap-2">
                    <Flame className="w-4 h-4 text-primary-500" aria-hidden="true" />
                    Últimos {teamRow.form.length} partidos
                  </span>
                  <div className="flex items-center gap-2">
                    {teamRow.form.map((res, idx) => (
                      <span
                        key={idx}
                        title={res === "W" ? "Ganó" : res === "D" ? "Empató" : "Perdió"}
                        className={`w-8 h-8 rounded-full font-mono text-xs font-bold flex items-center justify-center ${
                          res === "W"
                            ? "bg-emerald-600 text-white"
                            : res === "D"
                              ? "bg-amber-400 text-neutral-950"
                              : "bg-rose-600 text-white"
                        }`}
                      >
                        {res === "W" ? "G" : res === "D" ? "E" : "P"}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {/* Próximos compromisos con escudos */}
              {nextFixtures.length > 0 && (
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-primary-500 flex items-center gap-2">
                    <Calendar className="w-4 h-4" aria-hidden="true" />
                    Próximo Partido ({nextFixtures.length})
                  </h3>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {nextFixtures.map((u) => {
                      const hName = cleanTeamName(u.home);
                      const aName = cleanTeamName(u.away);
                      return (
                        <div
                          key={u.id}
                          className="rounded-2xl border border-primary-200 bg-primary-50/50 px-4 py-3 flex items-center justify-between gap-3 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0">
                            <img src={getTeamLogo(hName)} alt={hName} className="w-6 h-6 object-contain shrink-0" />
                            <span className="font-display font-bold text-neutral-900 truncate">{hName}</span>
                            <span className="text-primary-500 font-mono font-bold">vs</span>
                            <img src={getTeamLogo(aName)} alt={aName} className="w-6 h-6 object-contain shrink-0" />
                            <span className="font-display font-bold text-neutral-900 truncate">{aName}</span>
                          </div>
                          <span className="font-mono text-[11px] text-neutral-600 shrink-0">
                            {u.date || "Por definir"} · {formatTime12h(u.time)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Historial de partidos jugados con escudos */}
              <div className="space-y-2.5">
                <h3 className="font-mono text-xs font-bold uppercase tracking-wider text-neutral-500 flex items-center gap-2">
                  <Trophy className="w-4 h-4" aria-hidden="true" />
                  Partidos Jugados ({teamMatches.length})
                </h3>
                {teamMatches.length === 0 ? (
                  <p className="text-sm text-neutral-500">Sin partidos jugados aún.</p>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                    {teamMatches.map((m) => {
                      const isHome = cleanTeamName(m.home) === cleanName;
                      const opponentName = isHome ? cleanTeamName(m.away) : cleanTeamName(m.home);
                      const myG = isHome ? Number(m.gh) : Number(m.ga);
                      const oppG = isHome ? Number(m.ga) : Number(m.gh);
                      const outcome = myG > oppG ? "G" : myG < oppG ? "P" : "E";
                      const outcomeStyle =
                        outcome === "G"
                          ? "bg-emerald-600 text-white"
                          : outcome === "E"
                            ? "bg-amber-400 text-neutral-950"
                            : "bg-rose-600 text-white";
                      const outcomeWord =
                        outcome === "G" ? "Ganó" : outcome === "E" ? "Empató" : "Perdió";

                      return (
                        <div
                          key={m.id}
                          className="rounded-2xl border border-neutral-200 bg-white px-4 py-3 flex items-center justify-between gap-2 text-xs"
                        >
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span
                              title={outcomeWord}
                              className={`w-6 h-6 rounded-full font-mono text-[10px] font-bold flex items-center justify-center shrink-0 ${outcomeStyle}`}
                            >
                              {outcome}
                            </span>
                            <img
                              src={getTeamLogo(opponentName)}
                              alt={opponentName}
                              className="w-6 h-6 object-contain shrink-0"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="font-display font-bold text-neutral-900 truncate">
                                {opponentName}
                              </p>
                              <p className="font-mono text-[10px] text-neutral-400">
                                {outcomeWord} · Jornada {m.semana}
                              </p>
                            </div>
                          </div>
                          <span
                            className={`px-2.5 py-1 rounded-xl font-mono font-bold tabular-nums shrink-0 ${outcomeStyle}`}
                          >
                            {myG} - {oppG}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </Drawer.Content>
      </Drawer.Portal>
    </Drawer.Root>
  );
}
