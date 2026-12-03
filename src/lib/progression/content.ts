import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { assetUrl } from "../content";

const FILE = "data/games/progression.json";

export const progressionSchema = z.object({
  exemple: z.boolean().default(false),
  consigneChef: z.string().min(1),
  checklist: z.array(z.object({ id: z.string().min(1), label: z.string().min(1) })).min(2),
  signauxRepli: z.array(z.string().min(1)).min(1),
});
export type ProgressionContent = z.infer<typeof progressionSchema>;

export const progressionQuery = queryOptions({
  queryKey: ["games", "progression"],
  queryFn: async () => {
    const res = await fetch(assetUrl(FILE));
    if (!res.ok) throw new Error(`Fichier ${FILE} introuvable (HTTP ${res.status}).`);
    let data: unknown;
    try {
      data = await res.json();
    } catch {
      throw new Error(`Le fichier ${FILE} n'est pas un JSON valide.`);
    }
    const r = progressionSchema.safeParse(data);
    if (!r.success) {
      const f = r.error.issues[0];
      throw new Error(`Le fichier ${FILE} contient une erreur (${f?.path.join(".") ?? ""}) : ${f?.message ?? "format invalide"}`);
    }
    return r.data;
  },
});
