import { cleanTeamName, TEAMS, TEAM_COMBO_MAP, type LeagueMatch } from "@/data/seedData";

export type QualificationStatus = "qualified" | "in_contention" | "eliminated";

export interface TeamChancesSummary {
  status: QualificationStatus;
  currentPos: number;
  currentPts: number;
  pendingCount: number;
  maxPossiblePts: number;
  winsNeeded: number;
  shortLabel: string;
  explanation: string;
}

const COMBO_1_NAMES = TEAMS.filter((t) => t.combo === "Combo 1").map((t) => t.name);
const COMBO_2_NAMES = TEAMS.filter((t) => t.combo === "Combo 2").map((t) => t.name);

export function calculateTeamChances(teamName: string, matches: LeagueMatch[]): TeamChancesSummary {
  const teamClean = cleanTeamName(teamName);
  const combo = TEAM_COMBO_MAP[teamClean] || "Combo 1";
  const groupTeams = combo === "Combo 2" ? COMBO_2_NAMES : COMBO_1_NAMES;

  const standings: Record<
    string,
    { name: string; pts: number; gf: number; gc: number; dg: number; played: Set<string> }
  > = {};

  for (const name of groupTeams) {
    standings[name] = { name, pts: 0, gf: 0, gc: 0, dg: 0, played: new Set() };
  }

  for (const m of matches) {
    if (m.gh === null || m.ga === null) continue;
    const h = cleanTeamName(m.home);
    const a = cleanTeamName(m.away);
    if (!standings[h] || !standings[a]) continue;

    standings[h].played.add(a);
    standings[a].played.add(h);
    standings[h].gf += m.gh;
    standings[h].gc += m.ga;
    standings[a].gf += m.ga;
    standings[a].gc += m.gh;
    standings[h].dg = standings[h].gf - standings[h].gc;
    standings[a].dg = standings[a].gf - standings[a].gc;

    if (m.gh > m.ga) {
      standings[h].pts += 3;
    } else if (m.gh < m.ga) {
      standings[a].pts += 3;
    } else {
      standings[h].pts += 1;
      standings[a].pts += 1;
    }
  }

  const sorted = Object.values(standings).sort((a, b) => {
    if (b.pts !== a.pts) return b.pts - a.pts;
    if (b.dg !== a.dg) return b.dg - a.dg;
    if (b.gf !== a.gf) return b.gf - a.gf;
    return a.name.localeCompare(b.name);
  });

  const myStats = standings[teamClean] || {
    name: teamClean,
    pts: 0,
    gf: 0,
    gc: 0,
    dg: 0,
    played: new Set<string>(),
  };

  const currentPos = Math.max(1, sorted.findIndex((t) => t.name === teamClean) + 1);
  const pendingCount = groupTeams.filter((t) => t !== teamClean && !myStats.played.has(t)).length;
  const currentPts = myStats.pts;
  const maxPossiblePts = currentPts + pendingCount * 3;

  // Rivales que todavía podrían alcanzar o superar nuestros puntos actuales
  const rivalsCanReachCurrent = Object.values(standings).filter((t) => {
    if (t.name === teamClean) return false;
    const rivalPending = groupTeams.filter((r) => r !== t.name && !t.played.has(r)).length;
    return t.pts + rivalPending * 3 >= currentPts;
  }).length;

  const isDirectlyQualified = rivalsCanReachCurrent < 4;

  // Rivales que ya tienen estrictamente más puntos que nuestro máximo posible
  const rivalsAlreadyAboveMax = Object.values(standings).filter(
    (t) => t.name !== teamClean && t.pts > maxPossiblePts,
  ).length;

  const isDirectlyEliminated = rivalsAlreadyAboveMax >= 4 || (pendingCount === 0 && currentPos > 4);

  const pts4th = sorted[3]?.pts ?? 0;
  const pts5th = sorted[4]?.pts ?? 0;

  if (isDirectlyQualified) {
    return {
      status: "qualified",
      currentPos,
      currentPts,
      pendingCount,
      maxPossiblePts,
      winsNeeded: 0,
      shortLabel: "Clasificado",
      explanation:
        pendingCount > 0
          ? `Lugar asegurado en el Top 4. Le ${pendingCount === 1 ? "queda 1 partido" : `quedan ${pendingCount} partidos`}.`
          : "Lugar asegurado en el Top 4.",
    };
  }

  if (isDirectlyEliminated) {
    return {
      status: "eliminated",
      currentPos,
      currentPts,
      pendingCount,
      maxPossiblePts,
      winsNeeded: 0,
      shortLabel: "Eliminado",
      explanation: "Sin opciones matemáticas de entrar al Top 4.",
    };
  }

  // En disputa (amarillo): ya sea en Top 4 sin asegurar o fuera del Top 4 con chances
  if (currentPos <= 4) {
    // Cuántos puntos más necesita para superar el máximo del 5to o al menos asegurar margen
    const gapTo5th = Math.max(0, pts5th + 3 - currentPts);
    const winsNeeded = Math.min(pendingCount, Math.max(1, Math.ceil(gapTo5th / 3)));
    return {
      status: "in_contention",
      currentPos,
      currentPts,
      pendingCount,
      maxPossiblePts,
      winsNeeded,
      shortLabel: "Por asegurar",
      explanation: `En zona de clasificación, pero aún no asegurado. Ganar ${winsNeeded === 1 ? "su próximo partido" : `al menos ${winsNeeded} de sus próximos ${pendingCount} encuentros`} lo acerca al pase seguro.`,
    };
  }

  const ptsNeeded = Math.max(1, pts4th + 1 - currentPts);
  const winsNeeded = Math.min(pendingCount, Math.max(1, Math.ceil(ptsNeeded / 3)));

  return {
    status: "in_contention",
    currentPos,
    currentPts,
    pendingCount,
    maxPossiblePts,
    winsNeeded,
    shortLabel: "Con opciones",
    explanation: `Debe ganar ${winsNeeded === pendingCount ? `sus próximos ${winsNeeded}` : `al menos ${winsNeeded} de sus próximos ${pendingCount}`} ${winsNeeded === 1 ? "encuentro" : "encuentros"} y esperar resultados para entrar al Top 4.`,
  };
}
