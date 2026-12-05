import { useMemo, useState } from "react";
import { Trophy } from "lucide-react";
import type { StandingRow } from "@/data/seedData";
import { calculateTeamChances } from "@/lib/chancesCalculator";
import { LeagueProvider, useLeague } from "@/lib/LeagueProvider";
import { TeamDrawer } from "./TeamDrawer";

function StandingsBoardContent() {
  const { snapshot } = useLeague();
  const [selectedTeam, setSelectedTeam] = useState<string | null>(null);
  const [mobileCombo, setMobileCombo] = useState<"Combo 1" | "Combo 2">("Combo 1");

  const allStandings = useMemo(
    () => [...snapshot.combo1, ...snapshot.combo2],
    [snapshot.combo1, snapshot.combo2],
  );

  const renderTable = (title: string, badge: string, rows: StandingRow[]) => (
    <div className="rounded-[2.5rem] border-2 border-neutral-200 bg-white overflow-hidden shadow-xs anim-reveal">
      <div className="px-7 py-6 border-b border-neutral-100 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <span className="w-10 h-10 rounded-2xl bg-primary-100 text-primary-500 flex items-center justify-center">
            <Trophy className="w-5 h-5" aria-hidden="true" />
          </span>
          <div>
            <h2 className="font-display font-bold text-2xl text-neutral-900">{title}</h2>
            <p className="font-mono text-xs text-neutral-500">{rows.length} equipos · Top 4 clasifica</p>
          </div>
        </div>
        <span className="px-3.5 py-1 rounded-full bg-primary-50 border border-primary-200 font-mono text-xs font-bold text-primary-500">
          {badge}
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-neutral-100 text-[11px] font-mono uppercase tracking-wider text-neutral-500">
              <th className="py-3.5 pl-4 sm:pl-6 pr-2">#</th>
              <th className="py-3.5 px-2">Equipo</th>
              <th className="py-3.5 px-2 text-center">PJ</th>
              <th className="hidden sm:table-cell py-3.5 px-2 text-center">G</th>
              <th className="hidden sm:table-cell py-3.5 px-2 text-center">E</th>
              <th className="hidden sm:table-cell py-3.5 px-2 text-center">P</th>
              <th className="py-3.5 px-2 text-center">DG</th>
              <th className="hidden sm:table-cell py-3.5 px-2 text-center">Racha</th>
              <th className="py-3.5 pl-2 pr-4 sm:pr-6 text-right">PTS</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const isQualifying = row.pos <= 4;
              const isSelected = selectedTeam === row.name;
              const chance = calculateTeamChances(row.name, snapshot.matches);
              const badgeColor =
                chance.status === "qualified"
                  ? "bg-emerald-600 text-white"
                  : chance.status === "eliminated"
                    ? "bg-rose-600 text-white"
                    : "bg-amber-400 text-neutral-950";
              return (
                <tr
                  key={row.name}
                  onClick={() => setSelectedTeam(row.name)}
                  className={`border-b border-neutral-100 last:border-b-0 cursor-pointer transition-colors ${
                    isSelected
                      ? "bg-primary-100/70"
                      : isQualifying
                        ? "bg-primary-50/45 hover:bg-primary-50"
                        : "hover:bg-neutral-50"
                  }`}
                >
                  <td className="py-3.5 pl-4 sm:pl-6 pr-2 font-mono font-bold text-sm tabular-nums">
                    <span
                      title={chance.explanation}
                      className={`inline-flex items-center justify-center w-6 h-6 rounded-full text-xs ${badgeColor}`}
                    >
                      {row.pos}
                    </span>
                  </td>
                  <td className="py-3.5 px-2">
                    <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                      <img src={row.logo} alt={row.name} className="w-7 h-7 object-contain shrink-0" />
                      <span className="font-display font-bold text-xs sm:text-sm text-neutral-900 truncate">
                        {row.name}
                      </span>
                    </div>
                  </td>
                  <td className="py-3.5 px-2 text-center font-mono text-xs text-neutral-600 tabular-nums">{row.pj}</td>
                  <td className="hidden sm:table-cell py-3.5 px-2 text-center font-mono text-xs text-neutral-600 tabular-nums">{row.g}</td>
                  <td className="hidden sm:table-cell py-3.5 px-2 text-center font-mono text-xs text-neutral-600 tabular-nums">{row.e}</td>
                  <td className="hidden sm:table-cell py-3.5 px-2 text-center font-mono text-xs text-neutral-600 tabular-nums">{row.p}</td>
                  <td className="py-3.5 px-2 text-center font-mono text-xs font-semibold tabular-nums">
                    {row.dg > 0 ? `+${row.dg}` : row.dg}
                  </td>
                  <td className="hidden sm:table-cell py-3.5 px-2">
                    <div className="flex items-center justify-center gap-1" aria-label="Últimos 5 resultados">
                      {row.form.map((f, i) => (
                        <span
                          key={i}
                          title={f === "W" ? "Ganó" : f === "D" ? "Empató" : "Perdió"}
                          className={`w-2.5 h-2.5 rounded-full ${
                            f === "W"
                              ? "bg-emerald-500"
                              : f === "D"
                                ? "bg-amber-400"
                                : "bg-rose-500"
                          }`}
                        />
                      ))}
                    </div>
                  </td>
                  <td className="py-3.5 pl-2 pr-4 sm:pr-6 text-right font-mono font-bold text-sm sm:text-base text-primary-500 tabular-nums">
                    {row.pts}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );

  const renderCompactMobileTable = (title: string, rows: StandingRow[]) => (
    <div className="rounded-2xl border border-neutral-200 bg-white overflow-hidden">
      <div className="px-3.5 py-2.5 bg-neutral-50 border-b border-neutral-100 flex items-center justify-between text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-400">
        <div className="flex items-center gap-2">
          <span className="w-5 text-center">#</span>
          <span>{title}</span>
        </div>
        <div className="flex items-center gap-2">
          <span className="w-7 text-center">PJ</span>
          <span className="w-7 text-center">DG</span>
          <span className="w-9 text-right">PTS</span>
        </div>
      </div>
      <div className="divide-y divide-neutral-100">
        {rows.map((row) => {
          const chance = calculateTeamChances(row.name, snapshot.matches);
          const badgeColor =
            chance.status === "qualified"
              ? "bg-emerald-600 text-white"
              : chance.status === "eliminated"
                ? "bg-rose-600 text-white"
                : "bg-amber-400 text-neutral-950";
          return (
            <button
              key={row.name}
              type="button"
              onClick={() => setSelectedTeam(row.name)}
              className={`w-full text-left flex items-center justify-between px-3.5 py-2.5 active:bg-primary-50 transition-colors cursor-pointer ${
                row.pos <= 4 ? "bg-primary-50/35" : ""
              }`}
            >
              <div className="flex items-center gap-2.5 min-w-0 flex-1 pr-2">
                <span className={`w-5 h-5 rounded-full font-mono font-bold text-[10px] flex items-center justify-center shrink-0 ${badgeColor}`}>
                  {row.pos}
                </span>
                <img src={row.logo} alt={row.name} className="w-5 h-5 object-contain shrink-0" />
                <span className="font-display font-bold text-xs text-neutral-900 truncate">{row.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0 font-mono text-xs tabular-nums">
                <span className="w-7 text-center text-neutral-500">{row.pj}</span>
                <span className="w-7 text-center text-neutral-600 font-semibold">
                  {row.dg > 0 ? `+${row.dg}` : row.dg}
                </span>
                <span className="w-9 text-right font-bold text-primary-500">{row.pts}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );

  return (
    <div className="w-full">
      {/* ================================================================= */}
      {/* VISTA DE APLICACIÓN NATIVA (< 1024px: Celular, Tablet, Landscape) */}
      {/* ================================================================= */}
      <div className="lg:hidden px-4 pt-3 pb-4 space-y-3">
        {/* En teléfono vertical: Segmented Control estilo iOS */}
        <div className="md:hidden bg-neutral-100 p-1 rounded-xl grid grid-cols-2 gap-1">
          {(["Combo 1", "Combo 2"] as const).map((combo) => (
            <button
              key={combo}
              type="button"
              onClick={() => setMobileCombo(combo)}
              className={`py-2 rounded-lg font-display font-bold text-xs transition-all cursor-pointer active:scale-95 ${
                mobileCombo === combo
                  ? "bg-white text-neutral-900 shadow-2xs"
                  : "text-neutral-500"
              }`}
            >
              {combo === "Combo 1" ? "Combo 1 (Grupo A)" : "Combo 2 (Grupo B)"}
            </button>
          ))}
        </div>

        <div className="md:hidden">
          {mobileCombo === "Combo 1"
            ? renderCompactMobileTable("Equipo", snapshot.combo1)
            : renderCompactMobileTable("Equipo", snapshot.combo2)}
        </div>

        {/* En Tablet (md:) se muestran las 2 tablas compactas lado a lado */}
        <div className="hidden md:grid grid-cols-2 gap-4 items-start">
          {renderCompactMobileTable("Combo 1 · Grupo A", snapshot.combo1)}
          {renderCompactMobileTable("Combo 2 · Grupo B", snapshot.combo2)}
        </div>
      </div>

      {/* ================================================================= */}
      {/* VISTA DE ESCRITORIO COMPLETA (>= 1024px)                          */}
      {/* ================================================================= */}
      <div className="hidden lg:block max-w-7xl mx-auto px-6 lg:px-12 py-12 space-y-10">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="font-mono text-xs font-bold uppercase tracking-widest text-primary-500">
              Clasificación General
            </span>
            <h1 className="font-display font-bold text-4xl xl:text-5xl text-neutral-900">
              Tablas de Posiciones
            </h1>
          </div>
          <p className="text-sm text-neutral-600">
            Toca cualquier equipo para ver su ficha y partidos.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-8 items-start">
          {renderTable("Combo 1", "Grupo A", snapshot.combo1)}
          {renderTable("Combo 2", "Grupo B", snapshot.combo2)}
        </div>
      </div>

      <TeamDrawer
        teamName={selectedTeam}
        onClose={() => setSelectedTeam(null)}
        standings={allStandings}
        matches={snapshot.matches}
        upcomingMatches={snapshot.upcomingMatches}
      />
    </div>
  );
}

export default function StandingsBoard() {
  return (
    <LeagueProvider>
      <StandingsBoardContent />
    </LeagueProvider>
  );
}
