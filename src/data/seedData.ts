export type ComboName = "Combo 1" | "Combo 2";

export interface Team {
  legacyId: number;
  name: string;
  combo: ComboName;
  letter: string;
  logo: string;
}

export interface StandingRow {
  pos: number;
  name: string;
  combo: ComboName;
  pj: number;
  g: number;
  e: number;
  p: number;
  gf: number;
  gc: number;
  dg: number;
  pts: number;
  logo: string;
  form: ("W" | "D" | "L")[];
}

export interface LeagueMatch {
  id: number;
  semana: string;
  home: string;
  away: string;
  gh: number | null;
  ga: number | null;
  combo: ComboName | "Inter-Combos";
  homeLogo: string;
  awayLogo: string;
  estado: string;
  isForfait: boolean;
}

export interface UpcomingMatch {
  id: string;
  home: string;
  away: string;
  group?: string;
  field?: string;
  time?: string;
  date?: string;
  status?: string;
  importance?: string;
  gh?: number;
  ga?: number;
  isForfait?: boolean;
}

export interface BannerConfig {
  imageUrl: string;
  homeTeam: string;
  awayTeam: string;
  title: string;
  description: string;
  tags: string[];
}

export interface QuinielaScore {
  home: number;
  away: number;
}

export interface QuinielaRecord {
  userId: string;
  scores: Record<string, QuinielaScore>;
  isSubmitted: boolean;
  updatedAt: string;
}

export interface AdminCollaborator {
  email: string;
  name: string;
  role: string;
  permissions: string[];
  createdAt: string;
}

export interface LeagueSnapshot {
  teams: Team[];
  combo1: StandingRow[];
  combo2: StandingRow[];
  matches: LeagueMatch[];
  upcomingMatches: UpcomingMatch[];
  bannerConfig: BannerConfig;
  collaborators?: AdminCollaborator[];
}

export const TEAM_LOGOS: Record<string, string> = {
  "REPO F. C.": "/logos/Repo.png",
  "CHALLENGERS F. C.": "/logos/Challengers.png",
  "AJAX F. C.": "/logos/Ajax.png",
  "ADI F. C.": "/logos/ADI.png",
  "VICTUS F. C.": "/logos/Victus.png",
  "RESISTENCIA C. F.": "/logos/resistencia.png",
  "NEWELL'S F. C.": "/logos/newell.png",
  "DINASTY F. C.": "/logos/Dinasty.png",
  "TIKI TAKA ST G.": "/logos/TikiTaka.png",
  "E. GENERALES 03": "/logos/Generales.png",
  "VOLT F. C.": "/logos/Volt.png",
  "PISTON F. C.": "/logos/Pistons.png",
  "BREWERS F. C.": "/logos/Brewers.png",
  "LOS TILINES 67 F. C.": "/logos/Tilines.png",
  "TEAM SPORTIUM F. C.": "/logos/Sportium.png",
  "VETERANOS F. C.": "/logos/Veteranos.png",
  "PYTHON F. C.": "/logos/Python.png",
  "TORQUE UNITED": "/logos/Torque.png",
  "COMPILADORES F. C.": "/logos/Compiladores.png",
};

export const TEAM_COMBO_MAP: Record<string, ComboName> = {
  "DINASTY F. C.": "Combo 1",
  "NEWELL'S F. C.": "Combo 1",
  "TIKI TAKA ST G.": "Combo 1",
  "TEAM SPORTIUM F. C.": "Combo 1",
  "TORQUE UNITED": "Combo 1",
  "CHALLENGERS F. C.": "Combo 1",
  "PYTHON F. C.": "Combo 1",
  "REPO F. C.": "Combo 1",
  "BREWERS F. C.": "Combo 1",
  "E. GENERALES 03": "Combo 1",
  "VICTUS F. C.": "Combo 2",
  "COMPILADORES F. C.": "Combo 2",
  "ADI F. C.": "Combo 2",
  "AJAX F. C.": "Combo 2",
  "VETERANOS F. C.": "Combo 2",
  "VOLT F. C.": "Combo 2",
  "RESISTENCIA C. F.": "Combo 2",
  "PISTON F. C.": "Combo 2",
  "LOS TILINES 67 F. C.": "Combo 2",
};

export function cleanTeamName(name: string): string {
  if (!name) return "";
  const str = String(name)
    .replace(/\s*\([A-Za-z0-9\s]+\)/g, "")
    .trim()
    .toUpperCase();

  if (str.includes("VICTUS")) return "VICTUS F. C.";
  if (str.includes("COMPILADOR")) return "COMPILADORES F. C.";
  if (str.includes("DINASTY") || str.includes("DYNASTY")) return "DINASTY F. C.";
  if (str.includes("NEWELL") || str.includes("NEWEEL")) return "NEWELL'S F. C.";
  if (str.includes("TIKI")) return "TIKI TAKA ST G.";
  if (str.includes("SPORTIUM")) return "TEAM SPORTIUM F. C.";
  if (str.includes("TORQUE")) return "TORQUE UNITED";
  if (str.includes("CHALLENGER")) return "CHALLENGERS F. C.";
  if (str.includes("PYTHON")) return "PYTHON F. C.";
  if (str.includes("REPO")) return "REPO F. C.";
  if (str.includes("BREWER") || str.includes("BREE WER")) return "BREWERS F. C.";
  if (str.includes("GENERALES")) return "E. GENERALES 03";
  if (str.includes("ADI")) return "ADI F. C.";
  if (str.includes("AJAX")) return "AJAX F. C.";
  if (str.includes("VETERANO")) return "VETERANOS F. C.";
  if (str.includes("VOLT")) return "VOLT F. C.";
  if (str.includes("RESISTENCIA")) return "RESISTENCIA C. F.";
  if (str.includes("PISTON")) return "PISTON F. C.";
  if (str.includes("TILIN")) return "LOS TILINES 67 F. C.";
  return str;
}

export function getTeamLogo(teamName: string): string {
  const clean = cleanTeamName(teamName);
  return TEAM_LOGOS[clean] || "/logos/Dinasty.png";
}

export const TEAMS: Team[] = [
  { legacyId: 1, name: "DINASTY F. C.", combo: "Combo 1", letter: "A", logo: "/logos/Dinasty.png" },
  { legacyId: 2, name: "NEWELL'S F. C.", combo: "Combo 1", letter: "D", logo: "/logos/newell.png" },
  { legacyId: 3, name: "TIKI TAKA ST G.", combo: "Combo 1", letter: "B", logo: "/logos/TikiTaka.png" },
  { legacyId: 4, name: "TEAM SPORTIUM F. C.", combo: "Combo 1", letter: "C", logo: "/logos/Sportium.png" },
  { legacyId: 5, name: "TORQUE UNITED", combo: "Combo 1", letter: "H", logo: "/logos/Torque.png" },
  { legacyId: 6, name: "CHALLENGERS F. C.", combo: "Combo 1", letter: "K", logo: "/logos/Challengers.png" },
  { legacyId: 7, name: "PYTHON F. C.", combo: "Combo 1", letter: "E", logo: "/logos/Python.png" },
  { legacyId: 8, name: "REPO F. C.", combo: "Combo 1", letter: "F", logo: "/logos/Repo.png" },
  { legacyId: 9, name: "BREWERS F. C.", combo: "Combo 1", letter: "J", logo: "/logos/Brewers.png" },
  { legacyId: 10, name: "E. GENERALES 03", combo: "Combo 1", letter: "I", logo: "/logos/Generales.png" },
  { legacyId: 11, name: "COMPILADORES F. C.", combo: "Combo 2", letter: "L", logo: "/logos/Compiladores.png" },
  { legacyId: 12, name: "VICTUS F. C.", combo: "Combo 2", letter: "M", logo: "/logos/Victus.png" },
  { legacyId: 13, name: "ADI F. C.", combo: "Combo 2", letter: "N", logo: "/logos/ADI.png" },
  { legacyId: 14, name: "AJAX F. C.", combo: "Combo 2", letter: "O", logo: "/logos/Ajax.png" },
  { legacyId: 15, name: "VETERANOS F. C.", combo: "Combo 2", letter: "Q", logo: "/logos/Veteranos.png" },
  { legacyId: 16, name: "VOLT F. C.", combo: "Combo 2", letter: "S", logo: "/logos/Volt.png" },
  { legacyId: 17, name: "RESISTENCIA C. F.", combo: "Combo 2", letter: "P", logo: "/logos/resistencia.png" },
  { legacyId: 18, name: "PISTON F. C.", combo: "Combo 2", letter: "R", logo: "/logos/Pistons.png" },
  { legacyId: 19, name: "LOS TILINES 67 F. C.", combo: "Combo 2", letter: "T", logo: "/logos/Tilines.png" },
];

type RawMatchTuple = [number, string, string, number, number, string, string];

const RAW_MATCHES: RawMatchTuple[] = [
  [1, "1", "TEAM SPORTIUM F. C.", 1, 0, "E. GENERALES 03", "Finalizado"],
  [2, "1", "AJAX F. C.", 1, 0, "PISTON F. C.", "Finalizado"],
  [3, "1", "VETERANOS F. C.", 1, 3, "COMPILADORES F. C.", "Finalizado"],
  [4, "1", "ADI F. C.", 0, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [5, "1", "TIKI TAKA ST G.", 1, 3, "DINASTY F. C.", "Finalizado"],
  [6, "1", "VICTUS F. C.", 2, 0, "VETERANOS F. C.", "Finalizado"],
  [7, "1", "BREWERS F. C.", 1, 2, "NEWELL'S F. C.", "Finalizado"],
  [8, "1", "AJAX F. C.", 0, 3, "RESISTENCIA C. F.", "Finalizado"],
  [9, "1", "COMPILADORES F. C.", 4, 2, "PISTON F. C.", "Finalizado"],
  [10, "2", "VICTUS F. C.", 3, 0, "RESISTENCIA C. F.", "Finalizado"],
  [11, "2", "NEWELL'S F. C.", 4, 1, "CHALLENGERS F. C.", "Finalizado"],
  [12, "2", "ADI F. C.", 2, 1, "VOLT F. C.", "Finalizado"],
  [13, "2", "REPO F. C.", 0, 1, "DINASTY F. C.", "Finalizado"],
  [14, "2", "TORQUE UNITED", 0, 0, "PYTHON F. C.", "Finalizado"],
  [15, "2", "COMPILADORES F. C.", 2, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [16, "2", "TIKI TAKA ST G.", 1, 0, "TEAM SPORTIUM F. C.", "Finalizado"],
  [17, "2", "VETERANOS F. C.", 2, 0, "PISTON F. C.", "Finalizado"],
  [18, "2", "BREWERS F. C.", 2, 1, "E. GENERALES 03", "Finalizado"],
  [19, "2", "REPO F. C.", 0, 0, "PYTHON F. C.", "Finalizado"],
  [20, "3", "AJAX F. C.", 0, 0, "VICTUS F. C.", "Finalizado"],
  [21, "3", "CHALLENGERS F. C.", 3, 0, "TORQUE UNITED", "Finalizado"],
  [22, "3", "TIKI TAKA ST G.", 1, 0, "BREWERS F. C.", "Finalizado"],
  [23, "3", "ADI F. C.", 1, 0, "RESISTENCIA C. F.", "Finalizado"],
  [24, "3", "VOLT F. C.", 1, 1, "COMPILADORES F. C.", "Finalizado"],
  [25, "3", "DINASTY F. C.", 3, 0, "NEWELL'S F. C.", "Finalizado"],
  [26, "3", "TORQUE UNITED", 0, 1, "TEAM SPORTIUM F. C.", "Finalizado"],
  [27, "3", "PISTON F. C.", 3, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [28, "3", "REPO F. C.", 2, 0, "E. GENERALES 03", "Finalizado"],
  [29, "3", "CHALLENGERS F. C.", 0, 3, "PYTHON F. C.", "Finalizado"],
  [30, "4", "VOLT F. C.", 0, 0, "RESISTENCIA C. F.", "Finalizado"],
  [31, "4", "E. GENERALES 03", 2, 0, "CHALLENGERS F. C.", "Finalizado"],
  [32, "4", "COMPILADORES F. C.", 1, 0, "AJAX F. C.", "Finalizado"],
  [33, "4", "TORQUE UNITED", 1, 0, "BREWERS F. C.", "Finalizado"],
  [34, "5", "RESISTENCIA C. F.", 0, 1, "VETERANOS F. C.", "Finalizado"],
  [35, "5", "TIKI TAKA ST G.", 0, 0, "REPO F. C.", "Finalizado"],
  [36, "5", "VOLT F. C.", 1, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [37, "5", "ADI F. C.", 1, 0, "AJAX F. C.", "Finalizado"],
  [38, "5", "DINASTY F. C.", 2, 0, "PYTHON F. C.", "Finalizado"],
  [39, "5", "VOLT F. C.", 0, 0, "AJAX F. C.", "Finalizado"],
  [40, "5", "NEWELL'S F. C.", 1, 0, "E. GENERALES 03", "Finalizado"],
  [41, "5", "CHALLENGERS F. C.", 0, 3, "DINASTY F. C.", "Finalizado"],
  [42, "5", "PISTON F. C.", 0, 0, "RESISTENCIA C. F.", "Finalizado"],
  [43, "5", "BREWERS F. C.", 1, 1, "TEAM SPORTIUM F. C.", "Finalizado"],
  [44, "6", "AJAX F. C.", 1, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [45, "6", "NEWELL'S F. C.", 2, 0, "TEAM SPORTIUM F. C.", "Finalizado"],
  [46, "6", "VICTUS F. C.", 2, 1, "COMPILADORES F. C.", "Finalizado"],
  [47, "6", "BREWERS F. C.", 0, 2, "CHALLENGERS F. C.", "Finalizado"],
  [48, "6", "ADI F. C.", 0, 0, "VETERANOS F. C.", "Finalizado"],
  [49, "6", "TORQUE UNITED", 2, 0, "E. GENERALES 03", "Finalizado"],
  [50, "6", "NEWELL'S F. C.", 1, 0, "REPO F. C.", "Finalizado"],
  [51, "6", "TORQUE UNITED", 0, 2, "DINASTY F. C.", "Finalizado"],
  [52, "6", "RESISTENCIA C. F.", 0, 3, "COMPILADORES F. C.", "Finalizado"],
  [53, "6", "TIKI TAKA ST G.", 2, 1, "PYTHON F. C.", "Finalizado"],
  [54, "4", "VICTUS F. C.", 2, 0, "LOS TILINES 67 F. C.", "Finalizado"],
  [55, "7", "VICTUS F. C.", 1, 0, "ADI F. C.", "Finalizado"],
  [56, "7", "VICTUS F. C.", 2, 1, "PISTON F. C.", "Finalizado"],
  [57, "7", "VOLT F. C.", 1, 0, "PISTON F. C.", "Finalizado"],
  [58, "7", "REPO F. C.", 1, 0, "TORQUE UNITED", "Finalizado"],
  [59, "7", "TIKI TAKA ST G.", 1, 0, "E. GENERALES 03", "Finalizado"],
  [60, "7", "NEWELL'S F. C.", 1, 0, "TIKI TAKA ST G.", "Finalizado"],
  [61, "7", "BREWERS F. C.", 0, 1, "DINASTY F. C.", "Finalizado"],
  [62, "7", "RESISTENCIA C. F.", 0, 3, "LOS TILINES 67 F. C.", "Finalizado"],
  [63, "7", "PYTHON F. C.", 3, 0, "E. GENERALES 03", "Finalizado"],
  [64, "7", "AJAX F. C.", 1, 0, "VETERANOS F. C.", "Finalizado"],
  [65, "8", "CHALLENGERS F. C.", 0, 4, "TIKI TAKA ST G.", "Finalizado"],
  [66, "8", "VOLT F. C.", 1, 2, "VICTUS F. C.", "Finalizado"],
  [67, "8", "NEWELL'S F. C.", 1, 0, "TORQUE UNITED", "Finalizado"],
  [68, "8", "ADI F. C.", 0, 0, "PISTON F. C.", "Finalizado"],
  [69, "8", "TEAM SPORTIUM F. C.", 0, 3, "REPO F. C.", "Finalizado"],
  [70, "8", "NEWELL'S F. C.", 1, 1, "PYTHON F. C.", "Finalizado"],
  [71, "8", "DINASTY F. C.", 3, 0, "E. GENERALES 03", "Forfait"],
  [72, "8", "TORQUE UNITED", 0, 0, "TIKI TAKA ST G.", "Finalizado"],
  [73, "8", "VETERANOS F. C.", 0, 1, "LOS TILINES 67 F. C.", "Finalizado"],
  [74, "8", "TEAM SPORTIUM F. C.", 0, 3, "DINASTY F. C.", "Finalizado"],
];

export const INITIAL_MATCHES: LeagueMatch[] = RAW_MATCHES.map(
  ([id, semana, rawHome, gh, ga, rawAway, estado]) => {
    const home = cleanTeamName(rawHome);
    const away = cleanTeamName(rawAway);
    const homeCombo = TEAM_COMBO_MAP[home] || "Combo 1";
    const awayCombo = TEAM_COMBO_MAP[away] || "Combo 1";
    const isForfait = estado.toLowerCase().includes("forfait");
    return {
      id,
      semana,
      home,
      away,
      gh,
      ga,
      combo: homeCombo === awayCombo ? homeCombo : "Inter-Combos",
      homeLogo: getTeamLogo(home),
      awayLogo: getTeamLogo(away),
      estado,
      isForfait,
    };
  },
);

export const INITIAL_UPCOMING: UpcomingMatch[] = [];

export const INITIAL_BANNER: BannerConfig = {
  imageUrl: "https://res.cloudinary.com/drgozwprl/image/upload/v1790740347/ligafutbol/banners/exqtf9brcxz93st8vuy3.webp",
  homeTeam: "VICTUS F. C.",
  awayTeam: "VOLT F. C.",
  title: "VICTUS F. C. vs VOLT F. C.",
  description: "Choque estelar de la jornada en el Campus Central. El líder invicto del Combo 2 defiende la cima frente a Volt.",
  tags: ["Jornada Estelar", "Combo 2", "En Vivo"],
};

export function recalculateStandings(
  matches: LeagueMatch[],
  teams: Team[] = TEAMS,
): { combo1: StandingRow[]; combo2: StandingRow[] } {
  const orderedMatches = [...matches].sort((a, b) => Number(a.semana) - Number(b.semana) || a.id - b.id);

  const buildCombo = (combo: ComboName): StandingRow[] => {
    const comboTeams = teams.filter((t) => t.combo === combo);
    const rows = comboTeams.map((team) => {
      const teamName = cleanTeamName(team.name);
      const played = orderedMatches.filter(
        (m) =>
          m.gh !== null &&
          m.ga !== null &&
          (cleanTeamName(m.home) === teamName || cleanTeamName(m.away) === teamName),
      );

      let g = 0;
      let e = 0;
      let p = 0;
      let gf = 0;
      let gc = 0;
      const form: ("W" | "D" | "L")[] = [];

      for (const m of played) {
        const isHome = cleanTeamName(m.home) === teamName;
        const myGoals = isHome ? Number(m.gh) : Number(m.ga);
        const oppGoals = isHome ? Number(m.ga) : Number(m.gh);
        gf += myGoals;
        gc += oppGoals;
        if (myGoals > oppGoals) {
          g += 1;
          form.push("W");
        } else if (myGoals < oppGoals) {
          p += 1;
          form.push("L");
        } else {
          e += 1;
          form.push("D");
        }
      }

      const pts = g * 3 + e;
      const dg = gf - gc;

      return {
        pos: 0,
        name: teamName,
        combo,
        pj: played.length,
        g,
        e,
        p,
        gf,
        gc,
        dg,
        pts,
        logo: team.logo || getTeamLogo(teamName),
        form: form.slice(-5),
      };
    });

    rows.sort((a, b) => {
      if (b.pts !== a.pts) return b.pts - a.pts;
      if (b.dg !== a.dg) return b.dg - a.dg;
      if (b.gf !== a.gf) return b.gf - a.gf;
      return a.name.localeCompare(b.name);
    });

    return rows.map((row, idx) => ({ ...row, pos: idx + 1 }));
  };

  return {
    combo1: buildCombo("Combo 1"),
    combo2: buildCombo("Combo 2"),
  };
}

export function getInitialSnapshot(): LeagueSnapshot {
  const { combo1, combo2 } = recalculateStandings(INITIAL_MATCHES, TEAMS);
  return {
    teams: TEAMS,
    combo1,
    combo2,
    matches: INITIAL_MATCHES,
    upcomingMatches: INITIAL_UPCOMING,
    bannerConfig: INITIAL_BANNER,
    collaborators: [],
  };
}
