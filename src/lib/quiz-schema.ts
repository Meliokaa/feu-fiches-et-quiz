import { z } from "zod";

// Format of prepared question files in /public/data/quiz (used from step 2).
export const niveaux = ["facile", "modere", "difficile", "hardcore", "cauchemar"] as const;

const base = {
  id: z.string().min(1),
  document: z.string().min(1),
  niveau: z.enum(niveaux),
  enonce: z.string().min(1),
  explication: z.string().default(""),
  source: z.string().default(""),
  // Optional chapter of the document; must be one of the file's `themes`.
  theme: z.string().min(1).optional(),
};

export const questionSchema = z.discriminatedUnion("type", [
  z.object({ ...base, type: z.literal("qcm-unique"), choix: z.array(z.string()).min(2), reponse: z.number().int() }),
  z.object({ ...base, type: z.literal("qcm-multiple"), choix: z.array(z.string()).min(2), reponses: z.array(z.number().int()).min(1) }),
  z.object({ ...base, type: z.literal("vrai-faux"), reponse: z.boolean() }),
  z.object({ ...base, type: z.literal("reponse-courte"), reponsesAcceptees: z.array(z.string()).min(1) }),
]);

export type Question = z.infer<typeof questionSchema>;
