import { useEffect, useMemo, useState } from "react";
import { Drawer } from "vaul";
import { Shield, X } from "lucide-react";
import {
  cleanTeamName,
  getTeamLogo,
  type LeagueMatch,
  type StandingRow,
  type UpcomingMatch,
} from "@/data/seedData";
import { formatTime12h } from "@/lib/panamaTime";

export type MatchSheetItem =
  | { kind: "played"; match: LeagueMatch }
  | { kind: "upcoming"; match: UpcomingMatch };

interface MatchSheetProps {
  item: MatchSheetItem | null;
  onClose: () => void;
  onSelectTeam?: (teamName: string) => void;
  standings: StandingRow[];
  matches: LeagueMatch[];
}

export function MatchSheet({
  item,
  onClose,
  onSelectTeam,
  standings,
  matches,
}: MatchSheetProps) {
  const isOpen = Boolean(item);
  const [displayed, setDisplayed] = useState<MatchSheetItem | null>(item);

  useEffect(() => {
    if (item) setDisplayed(item);
  }, [item]);

  const info = useMemo(() => {
    if (!displayed) return null;
    const homeName = cleanTeamName(displayed.match.home);
    const awayName = cleanTeamName(displayed.match.away);
    const isLive = displayed.kind === "upcoming" && displayed.match.status === "en_vivo";
    const hasPlayedScore =
      displayed.kind === "played" &&
      displayed.match.gh !== null &&
      displayed.match.ga !== null;

    const gh = isLive
      ? (displayed.match.gh ?? 0)
      : hasPlayedScore
        ? displayed.match.gh
        : null;
    const ga = isLive
      ? (displayed.match.ga ?? 0)
      : hasPlayedScore
        ? displayed.match.ga
        : null;

    const subtitle =
      displayed.kind === "played"
        ? `Semana ${displayed.match.semana} · ${displayed.match.estado}`
        : isLive
          ? "Partido En Vivo"
          : `${displayed.match.date || "Próxima fecha"} · ${formatTime12h(displayed.match.time)}`;

    const homeRow = standings.find((r) => cleanTeamName(r.name) === homeName);
    const awayRow = standings.find((r) => cleanTeamName(r.name) === awayName);
    const h2h = matches.filter(
      (m) =>
        (cleanTeamName(m.home) === homeName && cleanTeamName(m.away) === awayName) ||
        (cleanTeamName(m.home) === awayName && cleanTeamName(m.away) === homeName),
    );

    return { homeName, awayName, isLive, gh, ga, subtitle, homeRow, awayRow, h2h };
  }, [displayed, standings, matches]);

  return (
    <Drawer.Root
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      onAnimationEnd={(open) => {
        if (!open) setDisplayed(null);
      }}
    >
      <Drawer.Portal>
        <Drawer.Overlay className="fixed inset-0 z-50 bg-black/45 backdrop-blur-[2px] vaul-overlay" />
        <Drawer.Content className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-2xl rounded-t-[2rem] bg-white text-neutral-900 shadow-2xl outline-none max-h-[88dvh] flex flex-col overflow-hidden vaul-sheet">
          {info && (
            <div className="overflow-y-auto flex-1 pb-[calc(1.25rem+env(safe-area-inset-bottom,0px))]">
              {/* Cabecera tipo estadio */}
              <div
                className={`px-5 pt-3.5 pb-6 text-white relative ${
                  info.isLive
                    ? "bg-gradient-to-b from-emerald-950 via-emerald-900 to-neutral-950"
                    : "bg-neutral-950"
                }`}
              >
                <div className="w-11 h-1 rounded-full bg-white/25 mx-auto mb-3" aria-hidden="true" />

                <div className="flex items-center justify-between gap-2 mb-4">
                  <span className="font-mono text-[11px] font-semibold text-white/75 truncate">
                    {info.subtitle}
                  </span>
                  <button
                    type="button"
                    onClick={onClose}
                    aria-label="Cerrar detalle del encuentro"
                    className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                </div>

                <Drawer.Title className="sr-only">
                  {info.homeName} contra {info.awayName}
                </Drawer.Title>
                <Drawer.Description className="sr-only">
                  Comparativa y marcador del encuentro
                </Drawer.Description>

                <div className="grid grid-cols-5 items-start gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onSelectTeam) setTimeout(() => onSelectTeam(info.homeName), 180);
                    }}
                    className="col-span-2 flex flex-col items-center text-center gap-2 cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-15 h-15 rounded-2xl bg-white/95 p-2 shadow-md flex items-center justify-center">
                      <img src={getTeamLogo(info.homeName)} alt={info.homeName} className="w-full h-full object-contain" />
                    </div>
                    <span className="font-display font-bold text-xs text-white leading-tight line-clamp-2">
                      {info.homeName}
                    </span>
                  </button>

                  <div className="col-span-1 flex flex-col items-center justify-center pt-3">
                    {info.gh !== null && info.ga !== null ? (
                      <div className="font-mono font-bold text-3xl text-white tabular-nums whitespace-nowrap">
                        {info.gh} <span className="opacity-40">-</span> {info.ga}
                      </div>
                    ) : (
                      <span className="font-display font-bold text-2xl text-primary-400">VS</span>
                    )}
                    {info.isLive && (
                      <span className="mt-1.5 inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-500 text-white font-mono text-[9px] font-bold uppercase">
                        <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                        Vivo
                      </span>
                    )}
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      if (onSelectTeam) setTimeout(() => onSelectTeam(info.awayName), 180);
                    }}
                    className="col-span-2 flex flex-col items-center text-center gap-2 cursor-pointer active:scale-95 transition-transform"
                  >
                    <div className="w-15 h-15 rounded-2xl bg-white/95 p-2 shadow-md flex items-center justify-center">
                      <img src={getTeamLogo(info.awayName)} alt={info.awayName} className="w-full h-full object-contain" />
                    </div>
                    <span className="font-display font-bold text-xs text-white leading-tight line-clamp-2">
                      {info.awayName}
                    </span>
                  </button>
                </div>
              </div>

              {/* Comparativa e Historial */}
              <div className="px-5 pt-5 space-y-5">
                <div className="space-y-2">
                  <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-400 text-center">
                    Comparativa en Tabla
                  </p>
                  <div className="rounded-2xl border border-neutral-200 divide-y divide-neutral-100 px-4">
                    {[
                      { label: "Posición", h: info.homeRow ? `#${info.homeRow.pos}` : "-", a: info.awayRow ? `#${info.awayRow.pos}` : "-" },
                      { label: "Puntos", h: info.homeRow?.pts ?? "-", a: info.awayRow?.pts ?? "-" },
                      { label: "Ganados", h: info.homeRow?.g ?? "-", a: info.awayRow?.g ?? "-" },
                      { label: "Dif. Goles", h: info.homeRow?.dg ?? "-", a: info.awayRow?.dg ?? "-" },
                    ].map((row) => (
                      <div key={row.label} className="grid grid-cols-3 items-center py-2.5 text-xs">
                        <span className="font-mono font-bold text-neutral-900 tabular-nums">{row.h}</span>
                        <span className="text-center font-semibold text-neutral-500">{row.label}</span>
                        <span className="font-mono font-bold text-neutral-900 text-right tabular-nums">{row.a}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {info.h2h.length > 0 && (
                  <div className="space-y-2">
                    <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-neutral-400 flex items-center gap-1.5">
                      <Shield className="w-3.5 h-3.5" aria-hidden="true" />
                      Enfrentamientos previos ({info.h2h.length})
                    </p>
                    <div className="space-y-1.5">
                      {info.h2h.map((h) => (
                        <div
                          key={h.id}
                          className="flex items-center justify-between text-xs rounded-xl bg-neutral-50 border border-neutral-200 px-3 py-2"
                        >
                          <span className="font-mono text-[11px] text-neutral-400">J{h.semana}</span>
                          <span className="font-display font-bold truncate max-w-[7.5rem]">{h.home}</span>
                          <span className="font-mono font-bold text-primary-500 tabular-nums">{h.gh}:{h.ga}</span>
                          <span className="font-display font-bold truncate max-w-[7.5rem] text-right">{h.away}</span>
                        </div>
                      ))}
                    </div>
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
