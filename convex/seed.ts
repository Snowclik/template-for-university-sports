import { mutationGeneric as mutation } from "convex/server";
import { v } from "convex/values";
import {
  INITIAL_BANNER,
  INITIAL_MATCHES,
  INITIAL_UPCOMING,
  TEAMS,
  recalculateStandings,
} from "../src/data/seedData";

export const seedAll = mutation({
  args: { force: v.optional(v.boolean()) },
  handler: async (ctx, args) => {
    const existingTeams = await ctx.db.query("teams").collect();
    if (existingTeams.length > 0 && !args.force) {
      return { seeded: false, reason: "Datos ya presentes en Convex." };
    }

    if (args.force) {
      const tables = ["teams", "standings", "matches", "upcomingMatches", "siteConfig"] as const;
      for (const table of tables) {
        const docs = await ctx.db.query(table).collect();
        for (const doc of docs) {
          await ctx.db.delete(doc._id);
        }
      }
    }

    for (const team of TEAMS) {
      await ctx.db.insert("teams", team);
    }

    for (const match of INITIAL_MATCHES) {
      await ctx.db.insert("matches", {
        legacyId: match.id,
        semana: match.semana,
        home: match.home,
        away: match.away,
        gh: match.gh,
        ga: match.ga,
        combo: match.combo,
        homeLogo: match.homeLogo,
        awayLogo: match.awayLogo,
        estado: match.estado,
        isForfait: match.isForfait,
      });
    }

    const { combo1, combo2 } = recalculateStandings(INITIAL_MATCHES, TEAMS);
    for (const row of [...combo1, ...combo2]) {
      await ctx.db.insert("standings", row);
    }

    for (const up of INITIAL_UPCOMING) {
      await ctx.db.insert("upcomingMatches", {
        itemId: up.id,
        home: up.home,
        away: up.away,
        group: up.group,
        field: up.field,
        time: up.time,
        date: up.date,
        status: up.status,
        importance: up.importance,
      });
    }

    await ctx.db.insert("siteConfig", {
      key: "home_banner_config",
      banner: INITIAL_BANNER,
      updatedAt: new Date().toISOString(),
    });

    return {
      seeded: true,
      teams: TEAMS.length,
      matches: INITIAL_MATCHES.length,
      upcoming: INITIAL_UPCOMING.length,
    };
  },
});
