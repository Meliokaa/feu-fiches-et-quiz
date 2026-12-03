import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { assetUrl } from "../content";

// Content for the quick games, one JSON file per game in /public/data/games.
const ex = { exemple: z.boolean().default(false) };
const duree = z.number().int().min(10).max(600).default(60);

export const vraiFauxSchema = z.object({ ...ex, duree, affirmations: z.array(z.object({ texte: z.string().min(1), reponse: z.boolean(), explication: z.string().default("") })).min(1) });
export const raccordSchema = z.object({ ...ex, duree, materiels: z.array(z.object({ id: z.string().min(1), nom: z.string().min(1), image: z.string().optional() })).min(4) });
export const plaquesSchema = z.object({
  ...ex,
  duree,
  elements: z.array(z.object({ type: z.enum(["onu", "pictogramme"]), libelle: z.string().min(1), image: z.string().optional(), risque: z.string().min(1) })).min(2),
});
export const triageSchema = z.object({ ...ex, duree, victimes: z.array(z.object({ description: z.string().min(1), categorie: z.enum(["UA", "UR"]) })).min(1) });
export const bilanSchema = z.object({ ...ex, manches: z.number().int().min(1).max(10).default(3), etapes: z.array(z.object({ id: z.string().min(1), lettre: z.string().min(1), label: z.string().min(1) })).min(2) });
export const etablissementSchema = z
  .object({
    ...ex,
    pieces: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(2),
    etablissements: z.array(z.object({ nom: z.string().min(1), type: z.enum(["LDT", "LDV"]), sequence: z.array(z.string().min(1)).min(2) })).min(1),
  })
  .superRefine((c, ctx) => {
    const ids = new Set(c.pieces.map((p) => p.id));
    c.etablissements.forEach((e, i) => e.sequence.forEach((s, j) => {
      if (!ids.has(s)) ctx.addIssue({ code: "custom", path: ["etablissements", i, "sequence", j], message: `pièce inconnue « ${s} »` });
    }));
  });

export const gameSchemas = {
  "vrai-faux": vraiFauxSchema,
  "raccord-mystere": raccordSchema,
  "plaques-danger": plaquesSchema,
  triage: triageSchema,
  "bilan-suap": bilanSchema,
  "etablissement-express": etablissementSchema,
} as const;
export type QuickGameId = keyof typeof gameSchemas;
export type GameContent<K extends QuickGameId> = z.infer<(typeof gameSchemas)[K]>;

export function parseGame<K extends QuickGameId>(id: K, file: string, data: unknown): GameContent<K> {
  const r = gameSchemas[id].safeParse(data);
  if (!r.success) {
    const f = r.error.issues[0];
    throw new Error(`Le fichier ${file} contient une erreur (${f?.path.join(".") ?? ""}) : ${f?.message ?? "format invalide"}`);
  }
  return r.data as GameContent<K>;
}

export function gameQuery<K extends QuickGameId>(id: K) {
  const file = `data/games/${id}.json`;
  return queryOptions({
    queryKey: ["games", id],
    queryFn: async () => {
      const res = await fetch(assetUrl(file));
      if (!res.ok) throw new Error(`Fichier ${file} introuvable (HTTP ${res.status}).`);
      let data: unknown;
      try { data = await res.json(); } catch { throw new Error(`Le fichier ${file} n'est pas un JSON valide.`); }
      return parseGame(id, file, data);
    },
  });
}
