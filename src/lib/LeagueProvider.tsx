import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { ConvexProvider, ConvexReactClient, useMutation, useQuery } from "convex/react";
import { makeFunctionReference } from "convex/server";
import {
  cleanTeamName,
  getInitialSnapshot,
  getTeamLogo,
  recalculateStandings,
  TEAM_COMBO_MAP,
  type BannerConfig,
  type LeagueMatch,
  type LeagueSnapshot,
  type QuinielaScore,
  type UpcomingMatch,
} from "@/data/seedData";

const LOCAL_STORE_KEY = "ligacrv-v2-store";
const LOCAL_QUINIELA_KEY = "ligacrv-v2-quinielas";

export interface UpsertMatchInput {
  id?: number;
  semana: string;
  home: string;
  away: string;
  gh: number | null;
  ga: number | null;
  estado?: string;
  isForfait?: boolean;
}

export interface LeagueContextValue {
  mode: "convex" | "local";
  convexUrl: string;
  loading: boolean;
  snapshot: LeagueSnapshot;
  upsertMatch: (input: UpsertMatchInput) => Promise<void>;
  deleteMatch: (id: number) => Promise<void>;
  saveMatchesBatch: (matches: LeagueMatch[]) => Promise<void>;
  saveUpcomingMatches: (upcoming: UpcomingMatch[]) => Promise<void>;
  saveBannerConfig: (banner: BannerConfig) => Promise<void>;
  saveCollaborator: (collab: { email: string; name: string; role: string; permissions: string[] }) => Promise<void>;
  deleteCollaborator: (email: string) => Promise<void>;
  saveQuiniela: (userId: string, scores: Record<string, QuinielaScore>, isSubmitted: boolean) => Promise<void>;
  loadQuiniela: (userId: string) => { scores: Record<string, QuinielaScore>; isSubmitted: boolean } | null;
  seedConvex: (force?: boolean) => Promise<{ seeded: boolean; reason?: string }>;
  resetLocalStore: () => void;
}

const LeagueContext = createContext<LeagueContextValue | null>(null);

export interface QuinielaRemoteData {
  userId: string;
  scores: Record<string, QuinielaScore>;
  isSubmitted: boolean;
  updatedAt: string;
}

const getSnapshotRef = makeFunctionReference<"query", Record<string, never>, LeagueSnapshot>("league:getSnapshot");
const getUserQuinielaRef = makeFunctionReference<"query", { userId: string }, QuinielaRemoteData | null>(
  "league:getUserQuiniela",
);
const upsertMatchRef = makeFunctionReference<"mutation", Record<string, unknown>, { id: number }>("league:upsertMatch");
const deleteMatchRef = makeFunctionReference<"mutation", { id: number }, { deleted: boolean }>("league:deleteMatch");
const saveMatchesBatchRef = makeFunctionReference<"mutation", { matches: Record<string, unknown>[] }, { count: number }>(
  "league:saveMatchesBatch",
);
const saveUpcomingRef = makeFunctionReference<"mutation", { upcoming: Record<string, unknown>[] }, { count: number }>(
  "league:saveUpcomingMatches",
);
const saveBannerRef = makeFunctionReference<"mutation", { banner: Record<string, unknown> }, { ok: boolean }>(
  "league:saveBannerConfig",
);
const saveCollaboratorRef = makeFunctionReference<
  "mutation",
  { email: string; name: string; role: string; permissions: string[] },
  { ok: boolean }
>("league:saveCollaborator");
const deleteCollaboratorRef = makeFunctionReference<"mutation", { email: string }, { deleted: boolean }>(
  "league:deleteCollaborator",
);
const saveQuinielaRef = makeFunctionReference<
  "mutation",
  { userId: string; scoresJson: string; isSubmitted: boolean },
  { ok: boolean }
>("league:saveQuiniela");
const seedAllRef = makeFunctionReference<"mutation", { force?: boolean }, { seeded: boolean; reason?: string }>(
  "seed:seedAll",
);

function readLocalSnapshot(): LeagueSnapshot {
  if (typeof window === "undefined") return getInitialSnapshot();
  try {
    const raw = localStorage.getItem(LOCAL_STORE_KEY);
    if (!raw) {
      const init = getInitialSnapshot();
      localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as LeagueSnapshot;
  } catch {
    return getInitialSnapshot();
  }
}

function writeLocalSnapshot(snapshot: LeagueSnapshot) {
  if (typeof window === "undefined") return;
  localStorage.setItem(LOCAL_STORE_KEY, JSON.stringify(snapshot));
  window.dispatchEvent(new CustomEvent("ligacrv:store-updated"));
}

function LocalLeagueProvider({ children }: { children: React.ReactNode }) {
  const [snapshot, setSnapshot] = useState<LeagueSnapshot>(() => getInitialSnapshot());
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setSnapshot(readLocalSnapshot());
    setLoading(false);

    const onUpdate = () => setSnapshot(readLocalSnapshot());
    window.addEventListener("storage", onUpdate);
    window.addEventListener("ligacrv:store-updated", onUpdate);
    return () => {
      window.removeEventListener("storage", onUpdate);
      window.removeEventListener("ligacrv:store-updated", onUpdate);
    };
  }, []);

  const upsertMatch = useCallback(async (input: UpsertMatchInput) => {
    const current = readLocalSnapshot();
    const home = cleanTeamName(input.home);
    const away = cleanTeamName(input.away);
    const homeCombo = TEAM_COMBO_MAP[home] || "Combo 1";
    const awayCombo = TEAM_COMBO_MAP[away] || "Combo 1";
    const nextId =
      input.id ?? (current.matches.length > 0 ? Math.max(...current.matches.map((m) => m.id)) + 1 : 1);

    const nextMatch: LeagueMatch = {
      id: nextId,
      semana: input.semana,
      home,
      away,
      gh: input.gh,
      ga: input.ga,
      combo: homeCombo === awayCombo ? homeCombo : "Inter-Combos",
      homeLogo: getTeamLogo(home),
      awayLogo: getTeamLogo(away),
      estado: input.isForfait ? "Forfait" : input.estado || "Finalizado",
      isForfait: Boolean(input.isForfait),
    };

    const exists = current.matches.some((m) => m.id === nextId);
    const matches = exists
      ? current.matches.map((m) => (m.id === nextId ? nextMatch : m))
      : [...current.matches, nextMatch];

    const { combo1, combo2 } = recalculateStandings(matches, current.teams);
    const updated: LeagueSnapshot = { ...current, matches, combo1, combo2 };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const deleteMatch = useCallback(async (id: number) => {
    const current = readLocalSnapshot();
    const matches = current.matches.filter((m) => m.id !== id);
    const { combo1, combo2 } = recalculateStandings(matches, current.teams);
    const updated: LeagueSnapshot = { ...current, matches, combo1, combo2 };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const saveMatchesBatch = useCallback(async (matches: LeagueMatch[]) => {
    const current = readLocalSnapshot();
    const { combo1, combo2 } = recalculateStandings(matches, current.teams);
    const updated: LeagueSnapshot = { ...current, matches, combo1, combo2 };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const saveCollaborator = useCallback(
    async (collab: { email: string; name: string; role: string; permissions: string[] }) => {
      const current = readLocalSnapshot();
      const emailClean = collab.email.toLowerCase().trim();
      const rest = (current.collaborators || []).filter((c) => c.email.toLowerCase() !== emailClean);
      const next = [
        ...rest,
        {
          email: emailClean,
          name: collab.name,
          role: collab.role,
          permissions: collab.permissions.filter((p) => p !== "accesos"),
          createdAt: new Date().toISOString(),
        },
      ];
      const updated: LeagueSnapshot = { ...current, collaborators: next };
      writeLocalSnapshot(updated);
      setSnapshot(updated);
    },
    [],
  );

  const deleteCollaborator = useCallback(async (email: string) => {
    const current = readLocalSnapshot();
    const emailClean = email.toLowerCase().trim();
    const next = (current.collaborators || []).filter((c) => c.email.toLowerCase() !== emailClean);
    const updated: LeagueSnapshot = { ...current, collaborators: next };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const saveUpcomingMatches = useCallback(async (upcomingMatches: UpcomingMatch[]) => {
    const current = readLocalSnapshot();
    const updated: LeagueSnapshot = { ...current, upcomingMatches };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const saveBannerConfig = useCallback(async (bannerConfig: BannerConfig) => {
    const current = readLocalSnapshot();
    const updated: LeagueSnapshot = { ...current, bannerConfig };
    writeLocalSnapshot(updated);
    setSnapshot(updated);
  }, []);

  const saveQuiniela = useCallback(
    async (userId: string, scores: Record<string, QuinielaScore>, isSubmitted: boolean) => {
      if (typeof window === "undefined") return;
      const raw = localStorage.getItem(LOCAL_QUINIELA_KEY);
      const map = raw ? (JSON.parse(raw) as Record<string, any>) : {};
      map[userId] = { scores, isSubmitted, updatedAt: new Date().toISOString() };
      localStorage.setItem(LOCAL_QUINIELA_KEY, JSON.stringify(map));
    },
    [],
  );

  const loadQuiniela = useCallback((userId: string) => {
    if (typeof window === "undefined") return null;
    try {
      const raw = localStorage.getItem(LOCAL_QUINIELA_KEY);
      if (!raw) return null;
      const map = JSON.parse(raw) as Record<string, { scores: Record<string, QuinielaScore>; isSubmitted: boolean }>;
      return map[userId] || null;
    } catch {
      return null;
    }
  }, []);

  const resetLocalStore = useCallback(() => {
    const fresh = getInitialSnapshot();
    writeLocalSnapshot(fresh);
    setSnapshot(fresh);
  }, []);

  const value = useMemo<LeagueContextValue>(
    () => ({
      mode: "local",
      convexUrl: "",
      loading,
      snapshot,
      upsertMatch,
      deleteMatch,
      saveMatchesBatch,
      saveUpcomingMatches,
      saveBannerConfig,
      saveCollaborator,
      deleteCollaborator,
      saveQuiniela,
      loadQuiniela,
      seedConvex: async () => ({ seeded: false, reason: "Configura CONVEX_URL en .env para sembrar Convex." }),
      resetLocalStore,
    }),
    [
      loading,
      snapshot,
      upsertMatch,
      deleteMatch,
      saveMatchesBatch,
      saveUpcomingMatches,
      saveBannerConfig,
      saveCollaborator,
      deleteCollaborator,
      saveQuiniela,
      loadQuiniela,
      resetLocalStore,
    ],
  );

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

const SESSION_CACHE_KEY = "ligacrv_convex_snapshot_cache_v2";
let cachedRemoteSnapshot: LeagueSnapshot | null = null;

function readSessionCachedSnapshot(): LeagueSnapshot | null {
  if (cachedRemoteSnapshot) return cachedRemoteSnapshot;
  if (typeof window === "undefined") return null;
  try {
    const raw = sessionStorage.getItem(SESSION_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as LeagueSnapshot;
    if (parsed && Array.isArray(parsed.teams) && parsed.teams.length > 0) {
      cachedRemoteSnapshot = parsed;
      return parsed;
    }
  } catch {
    return null;
  }
  return null;
}

function writeSessionCachedSnapshot(snap: LeagueSnapshot) {
  cachedRemoteSnapshot = snap;
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(SESSION_CACHE_KEY, JSON.stringify(snap));
  } catch {
    // Ignore storage quota errors
  }
}

function ConvexLeagueBridge({ convexUrl, children }: { convexUrl: string; children: React.ReactNode }) {
  const remoteSnapshot = useQuery(getSnapshotRef, {});
  const mutateUpsertMatch = useMutation(upsertMatchRef);
  const mutateDeleteMatch = useMutation(deleteMatchRef);
  const mutateMatchesBatch = useMutation(saveMatchesBatchRef);
  const mutateUpcoming = useMutation(saveUpcomingRef);
  const mutateBanner = useMutation(saveBannerRef);
  const mutateSaveCollab = useMutation(saveCollaboratorRef);
  const mutateDeleteCollab = useMutation(deleteCollaboratorRef);
  const mutateQuiniela = useMutation(saveQuinielaRef);
  const mutateSeed = useMutation(seedAllRef);

  const fallback = useMemo(() => readSessionCachedSnapshot() || getInitialSnapshot(), []);
  const hasRemoteData = Boolean(remoteSnapshot && remoteSnapshot.teams.length > 0);

  useEffect(() => {
    if (hasRemoteData && remoteSnapshot) {
      writeSessionCachedSnapshot(remoteSnapshot);
    }
  }, [hasRemoteData, remoteSnapshot]);

  const snapshot = hasRemoteData && remoteSnapshot ? remoteSnapshot : fallback;

  const value = useMemo<LeagueContextValue>(
    () => ({
      mode: "convex",
      convexUrl,
      loading: remoteSnapshot === undefined,
      snapshot,
      upsertMatch: async (input) => {
        await mutateUpsertMatch({ ...input });
      },
      deleteMatch: async (id) => {
        await mutateDeleteMatch({ id });
      },
      saveMatchesBatch: async (matches) => {
        await mutateMatchesBatch({
          matches: matches.map((m) => ({
            id: m.id,
            semana: m.semana,
            home: m.home,
            away: m.away,
            gh: m.gh,
            ga: m.ga,
            estado: m.estado,
            isForfait: m.isForfait,
          })),
        });
      },
      saveUpcomingMatches: async (upcoming) => {
        await mutateUpcoming({ upcoming: upcoming.map((u) => ({ ...u })) });
      },
      saveBannerConfig: async (banner) => {
        await mutateBanner({ banner: { ...banner } });
      },
      saveCollaborator: async (collab) => {
        await mutateSaveCollab(collab);
      },
      deleteCollaborator: async (email) => {
        await mutateDeleteCollab({ email });
      },
      saveQuiniela: async (userId, scores, isSubmitted) => {
        await mutateQuiniela({ userId, scoresJson: JSON.stringify(scores), isSubmitted });
      },
      loadQuiniela: (userId) => {
        if (typeof window === "undefined") return null;
        try {
          const raw = localStorage.getItem(LOCAL_QUINIELA_KEY);
          if (!raw) return null;
          const map = JSON.parse(raw) as Record<string, { scores: Record<string, QuinielaScore>; isSubmitted: boolean }>;
          return map[userId] || null;
        } catch {
          return null;
        }
      },
      seedConvex: async (force = false) => {
        return await mutateSeed({ force });
      },
      resetLocalStore: () => {},
    }),
    [
      convexUrl,
      remoteSnapshot,
      snapshot,
      mutateUpsertMatch,
      mutateDeleteMatch,
      mutateMatchesBatch,
      mutateUpcoming,
      mutateBanner,
      mutateSaveCollab,
      mutateDeleteCollab,
      mutateQuiniela,
      mutateSeed,
    ],
  );

  return <LeagueContext.Provider value={value}>{children}</LeagueContext.Provider>;
}

const convexUrlEnv = (import.meta.env.CONVEX_URL || "").trim();
let sharedConvexClient: ConvexReactClient | null = null;
if (convexUrlEnv) {
  sharedConvexClient = new ConvexReactClient(convexUrlEnv);
}

export function LeagueProvider({ children }: { children: React.ReactNode }) {
  if (sharedConvexClient && convexUrlEnv) {
    return (
      <ConvexProvider client={sharedConvexClient}>
        <ConvexLeagueBridge convexUrl={convexUrlEnv}>{children}</ConvexLeagueBridge>
      </ConvexProvider>
    );
  }
  return <LocalLeagueProvider>{children}</LocalLeagueProvider>;
}

export function useLeague(): LeagueContextValue {
  const ctx = useContext(LeagueContext);
  if (!ctx) {
    throw new Error("useLeague debe usarse dentro de <LeagueProvider>");
  }
  return ctx;
}

function useConvexUserQuiniela(userId: string | undefined): {
  data: QuinielaRemoteData | null | undefined;
  loading: boolean;
} {
  const res = useQuery(getUserQuinielaRef, userId ? { userId } : "skip");
  return {
    data: res,
    loading: Boolean(userId) && res === undefined,
  };
}

export function useUserQuiniela(userId: string | undefined): {
  data: QuinielaRemoteData | null | undefined;
  loading: boolean;
} {
  const ctx = useLeague();
  if (ctx.mode === "convex") {
    return useConvexUserQuiniela(userId);
  }
  if (!userId) return { data: null, loading: false };
  const local = ctx.loadQuiniela(userId);
  return {
    data: local
      ? {
          userId,
          scores: local.scores,
          isSubmitted: local.isSubmitted,
          updatedAt: new Date().toISOString(),
        }
      : null,
    loading: false,
  };
}
