import { mutationGeneric as mutation, queryGeneric as query } from "convex/server";
import { v } from "convex/values";
import {
  INITIAL_BANNER,
  cleanTeamName,
  getTeamLogo,
  recalculateStandings,
  TEAM_COMBO_MAP,
  type LeagueMatch,
  type Team,
} from "../src/data/seedData";

export const getSnapshot = query({
  args: {},
  handler: async (ctx) => {
    const [teamsDocs, standingsDocs, matchesDocs, upcomingDocs, bannerDoc, collabDocs] = await Promise.all([
      ctx.db.query("teams").collect(),
      ctx.db.query("standings").collect(),
      ctx.db.query("matches").collect(),
      ctx.db.query("upcomingMatches").collect(),
      ctx.db
        .query("siteConfig")
        .withIndex("by_key", (q) => q.eq("key", "home_banner_config"))
        .first(),
      ctx.db.query("adminCollaborators").collect(),
    ]);

    const teams = teamsDocs
      .map((d) => ({
        legacyId: d.legacyId as number,
        name: d.name as string,
        combo: d.combo as "Combo 1" | "Combo 2",
        letter: d.letter as string,
        logo: d.logo as string,
      }))
      .sort((a, b) => a.legacyId - b.legacyId);

    const standings = standingsDocs.map((d) => ({
      pos: d.pos as number,
      name: d.name as string,
      combo: d.combo as "Combo 1" | "Combo 2",
      pj: d.pj as number,
      g: d.g as number,
      e: d.e as number,
      p: d.p as number,
      gf: d.gf as number,
      gc: d.gc as number,
      dg: d.dg as number,
      pts: d.pts as number,
      logo: d.logo as string,
      form: d.form as ("W" | "D" | "L")[],
    }));

    const combo1 = standings.filter((s) => s.combo === "Combo 1").sort((a, b) => a.pos - b.pos);
    const combo2 = standings.filter((s) => s.combo === "Combo 2").sort((a, b) => a.pos - b.pos);

    const matches = matchesDocs
      .map((d) => ({
        id: d.legacyId as number,
        semana: d.semana as string,
        home: d.home as string,
        away: d.away as string,
        gh: d.gh as number | null,
        ga: d.ga as number | null,
        combo: d.combo as "Combo 1" | "Combo 2" | "Inter-Combos",
        homeLogo: d.homeLogo as string,
        awayLogo: d.awayLogo as string,
        estado: d.estado as string,
        isForfait: d.isForfait as boolean,
      }))
      .sort((a, b) => a.id - b.id);

    const upcomingMatches = upcomingDocs.map((d) => ({
      id: d.itemId as string,
      home: d.home as string,
      away: d.away as string,
      group: d.group as string | undefined,
      field: d.field as string | undefined,
      time: d.time as string | undefined,
      date: d.date as string | undefined,
      status: d.status as string | undefined,
      importance: d.importance as string | undefined,
      gh: typeof d.gh === "number" ? d.gh : 0,
      ga: typeof d.ga === "number" ? d.ga : 0,
      isForfait: Boolean(d.isForfait),
    }));

    const collaborators = collabDocs.map((d) => ({
      email: d.email as string,
      name: d.name as string,
      role: d.role as string,
      permissions: d.permissions as string[],
      createdAt: d.createdAt as string,
    }));

    return {
      teams,
      combo1,
      combo2,
      matches,
      upcomingMatches,
      bannerConfig: bannerDoc?.banner ?? INITIAL_BANNER,
      collaborators,
    };
  },
});

export const getUserQuiniela = query({
  args: { userId: v.string() },
  handler: async (ctx, args) => {
    const doc = await ctx.db
      .query("quinielas")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    if (!doc) return null;
    return {
      userId: doc.userId as string,
      scores: JSON.parse(doc.scoresJson as string) as Record<string, { home: number; away: number }>,
      isSubmitted: doc.isSubmitted as boolean,
      updatedAt: doc.updatedAt as string,
    };
  },
});

async function recomputeAndPersistStandings(ctx: { db: any }) {
  const [teamsDocs, matchesDocs, existingStandings] = await Promise.all([
    ctx.db.query("teams").collect(),
    ctx.db.query("matches").collect(),
    ctx.db.query("standings").collect(),
  ]);

  const teams: Team[] = teamsDocs.map((d: any) => ({
    legacyId: d.legacyId,
    name: d.name,
    combo: d.combo,
    letter: d.letter,
    logo: d.logo,
  }));

  const matches: LeagueMatch[] = matchesDocs.map((d: any) => ({
    id: d.legacyId,
    semana: d.semana,
    home: d.home,
    away: d.away,
    gh: d.gh,
    ga: d.ga,
    combo: d.combo,
    homeLogo: d.homeLogo,
    awayLogo: d.awayLogo,
    estado: d.estado,
    isForfait: d.isForfait,
  }));

  const { combo1, combo2 } = recalculateStandings(matches, teams);

  for (const row of existingStandings) {
    await ctx.db.delete(row._id);
  }
  for (const row of [...combo1, ...combo2]) {
    await ctx.db.insert("standings", row);
  }
}

export const upsertMatch = mutation({
  args: {
    id: v.optional(v.number()),
    semana: v.string(),
    home: v.string(),
    away: v.string(),
    gh: v.union(v.number(), v.null()),
    ga: v.union(v.number(), v.null()),
    estado: v.optional(v.string()),
    isForfait: v.optional(v.boolean()),
  },
  handler: async (ctx, args) => {
    const home = cleanTeamName(args.home);
    const away = cleanTeamName(args.away);
    const homeCombo = TEAM_COMBO_MAP[home] || "Combo 1";
    const awayCombo = TEAM_COMBO_MAP[away] || "Combo 1";
    const combo = homeCombo === awayCombo ? homeCombo : "Inter-Combos";
    const estado = args.isForfait ? "Forfait" : args.estado || "Finalizado";

    const allMatches = await ctx.db.query("matches").collect();
    const targetId =
      args.id ??
      (allMatches.length > 0 ? Math.max(...allMatches.map((m) => m.legacyId as number)) + 1 : 1);

    const existing = await ctx.db
      .query("matches")
      .withIndex("by_legacy_id", (q) => q.eq("legacyId", targetId))
      .first();

    const payload = {
      legacyId: targetId,
      semana: args.semana,
      home,
      away,
      gh: args.gh,
      ga: args.ga,
      combo,
      homeLogo: getTeamLogo(home),
      awayLogo: getTeamLogo(away),
      estado,
      isForfait: Boolean(args.isForfait),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("matches", payload);
    }

    await recomputeAndPersistStandings(ctx);
    return { id: targetId };
  },
});

export const deleteMatch = mutation({
  args: { id: v.number() },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("matches")
      .withIndex("by_legacy_id", (q) => q.eq("legacyId", args.id))
      .first();

    if (existing) {
      await ctx.db.delete(existing._id);
      await recomputeAndPersistStandings(ctx);
    }
    return { deleted: Boolean(existing) };
  },
});

export const saveUpcomingMatches = mutation({
  args: {
    upcoming: v.array(
      v.object({
        id: v.string(),
        home: v.string(),
        away: v.string(),
        group: v.optional(v.string()),
        field: v.optional(v.string()),
        time: v.optional(v.string()),
        date: v.optional(v.string()),
        status: v.optional(v.string()),
        importance: v.optional(v.string()),
        gh: v.optional(v.number()),
        ga: v.optional(v.number()),
        isForfait: v.optional(v.boolean()),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("upcomingMatches").collect();
    for (const doc of existing) {
      await ctx.db.delete(doc._id);
    }
    for (const item of args.upcoming) {
      await ctx.db.insert("upcomingMatches", {
        itemId: item.id,
        home: cleanTeamName(item.home),
        away: cleanTeamName(item.away),
        group: item.group,
        field: item.field,
        time: item.time,
        date: item.date,
        status: item.status || "proximo",
        importance: item.importance || "Partido Oficial",
        gh: typeof item.gh === "number" ? item.gh : 0,
        ga: typeof item.ga === "number" ? item.ga : 0,
        isForfait: Boolean(item.isForfait),
      });
    }
    return { count: args.upcoming.length };
  },
});

export const saveBannerConfig = mutation({
  args: {
    banner: v.object({
      imageUrl: v.string(),
      homeTeam: v.string(),
      awayTeam: v.string(),
      title: v.string(),
      description: v.string(),
      tags: v.array(v.string()),
    }),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("siteConfig")
      .withIndex("by_key", (q) => q.eq("key", "home_banner_config"))
      .first();

    const payload = {
      key: "home_banner_config",
      banner: args.banner,
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("siteConfig", payload);
    }
    return { ok: true };
  },
});

export const saveQuiniela = mutation({
  args: {
    userId: v.string(),
    scoresJson: v.string(),
    isSubmitted: v.boolean(),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db
      .query("quinielas")
      .withIndex("by_user", (q) => q.eq("userId", args.userId))
      .first();

    const payload = {
      userId: args.userId,
      scoresJson: args.scoresJson,
      isSubmitted: args.isSubmitted,
      updatedAt: new Date().toISOString(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("quinielas", payload);
    }
    return { ok: true };
  },
});

export const saveMatchesBatch = mutation({
  args: {
    matches: v.array(
      v.object({
        id: v.number(),
        semana: v.string(),
        home: v.string(),
        away: v.string(),
        gh: v.union(v.number(), v.null()),
        ga: v.union(v.number(), v.null()),
        estado: v.string(),
        isForfait: v.boolean(),
      }),
    ),
  },
  handler: async (ctx, args) => {
    const existing = await ctx.db.query("matches").collect();
    for (const doc of existing) {
      await ctx.db.delete(doc._id);
    }
    for (const m of args.matches) {
      const home = cleanTeamName(m.home);
      const away = cleanTeamName(m.away);
      const homeCombo = TEAM_COMBO_MAP[home] || "Combo 1";
      const awayCombo = TEAM_COMBO_MAP[away] || "Combo 1";
      await ctx.db.insert("matches", {
        legacyId: m.id,
        semana: m.semana,
        home,
        away,
        gh: m.gh,
        ga: m.ga,
        combo: homeCombo === awayCombo ? homeCombo : "Inter-Combos",
        homeLogo: getTeamLogo(home),
        awayLogo: getTeamLogo(away),
        estado: m.isForfait ? "Forfait" : m.estado || (m.gh === null ? "Indefinido" : "Finalizado"),
        isForfait: Boolean(m.isForfait),
      });
    }
    await recomputeAndPersistStandings(ctx);
    return { count: args.matches.length };
  },
});

export const saveCollaborator = mutation({
  args: {
    email: v.string(),
    name: v.string(),
    role: v.string(),
    permissions: v.array(v.string()),
  },
  handler: async (ctx, args) => {
    const emailClean = args.email.toLowerCase().trim();
    const safePerms = args.permissions.filter((p) => p !== "accesos");
    const existing = await ctx.db
      .query("adminCollaborators")
      .withIndex("by_email", (q) => q.eq("email", emailClean))
      .first();

    const payload = {
      email: emailClean,
      name: args.name.trim(),
      role: args.role || "custom",
      permissions: safePerms,
      createdAt: existing ? (existing.createdAt as string) : new Date().toISOString(),
    };

    if (existing) {
      await ctx.db.patch(existing._id, payload);
    } else {
      await ctx.db.insert("adminCollaborators", payload);
    }
    return { ok: true };
  },
});

export const deleteCollaborator = mutation({
  args: { email: v.string() },
  handler: async (ctx, args) => {
    const emailClean = args.email.toLowerCase().trim();
    const existing = await ctx.db
      .query("adminCollaborators")
      .withIndex("by_email", (q) => q.eq("email", emailClean))
      .first();
    if (existing) {
      await ctx.db.delete(existing._id);
    }
    return { deleted: Boolean(existing) };
  },
});
