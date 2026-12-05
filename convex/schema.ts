import { defineSchema, defineTable } from "convex/server";
import { v } from "convex/values";

export default defineSchema({
  teams: defineTable({
    legacyId: v.number(),
    name: v.string(),
    combo: v.union(v.literal("Combo 1"), v.literal("Combo 2")),
    letter: v.string(),
    logo: v.string(),
  }).index("by_combo", ["combo"]),

  standings: defineTable({
    combo: v.union(v.literal("Combo 1"), v.literal("Combo 2")),
    pos: v.number(),
    name: v.string(),
    pj: v.number(),
    g: v.number(),
    e: v.number(),
    p: v.number(),
    gf: v.number(),
    gc: v.number(),
    dg: v.number(),
    pts: v.number(),
    logo: v.string(),
    form: v.array(v.union(v.literal("W"), v.literal("D"), v.literal("L"))),
  }).index("by_combo", ["combo", "pos"]),

  matches: defineTable({
    legacyId: v.number(),
    semana: v.string(),
    home: v.string(),
    away: v.string(),
    gh: v.union(v.number(), v.null()),
    ga: v.union(v.number(), v.null()),
    combo: v.union(v.literal("Combo 1"), v.literal("Combo 2"), v.literal("Inter-Combos")),
    homeLogo: v.string(),
    awayLogo: v.string(),
    estado: v.string(),
    isForfait: v.boolean(),
  })
    .index("by_legacy_id", ["legacyId"])
    .index("by_semana", ["semana"]),

  upcomingMatches: defineTable({
    itemId: v.string(),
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
  }).index("by_item_id", ["itemId"]),

  siteConfig: defineTable({
    key: v.string(),
    banner: v.object({
      imageUrl: v.string(),
      homeTeam: v.string(),
      awayTeam: v.string(),
      title: v.string(),
      description: v.string(),
      tags: v.array(v.string()),
    }),
    updatedAt: v.string(),
  }).index("by_key", ["key"]),

  quinielas: defineTable({
    userId: v.string(),
    scoresJson: v.string(),
    isSubmitted: v.boolean(),
    updatedAt: v.string(),
  }).index("by_user", ["userId"]),

  adminCollaborators: defineTable({
    email: v.string(),
    name: v.string(),
    role: v.string(),
    permissions: v.array(v.string()),
    createdAt: v.string(),
  }).index("by_email", ["email"]),
});
