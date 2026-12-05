import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { assetUrl } from "./content";
import { niveaux, questionSchema, type Question } from "./quiz-schema";
import { shuffle } from "./games/scoring";

// Prepared question files: data/quiz/index.json lists one file per document.
export const quizIndexSchema = z.object({ fichiers: z.array(z.string().min(1)).min(1) });
export const quizFileSchema = z.object({ document: z.string().min(1), exemple: z.boolean().default(false), questions: z.array(questionSchema).min(1) })
  .superRefine((f, ctx) => {
    f.questions.forEach((q, i) => {
      if (q.document !== f.document) ctx.addIssue({ code: "custom", path: ["questions", i, "document"], message: `doit valoir « ${f.document} »` });
      if (q.type === "qcm-unique" && (q.reponse < 0 || q.reponse >= q.choix.length)) ctx.addIssue({ code: "custom", path: ["questions", i, "reponse"], message: "index hors des choix" });
      if (q.type === "qcm-multiple" && q.reponses.some((r) => r < 0 || r >= q.choix.length)) ctx.addIssue({ code: "custom", path: ["questions", i, "reponses"], message: "index hors des choix" });
    });
  });

export const types = ["qcm-unique", "qcm-multiple", "vrai-faux", "reponse-courte"] as const;
export type QuestionType = (typeof types)[number];
export type Niveau = (typeof niveaux)[number];
export const typeLabels: Record<QuestionType, string> = { "qcm-unique": "QCM une réponse", "qcm-multiple": "QCM plusieurs réponses", "vrai-faux": "Vrai / Faux", "reponse-courte": "Réponse courte" };
export const niveauLabels: Record<Niveau, string> = { facile: "Facile", modere: "Modéré", difficile: "Difficile", hardcore: "Hardcore" };

function issue(file: string, e: z.ZodError): Error {
  const f = e.issues[0];
  return new Error(`Le fichier ${file} contient une erreur (${f?.path.join(".") ?? ""}) : ${f?.message ?? "format invalide"}`);
}

async function getJson(file: string): Promise<unknown> {
  const res = await fetch(assetUrl(file));
  if (!res.ok) throw new Error(`Fichier ${file} introuvable (HTTP ${res.status}).`);
  try { return await res.json(); } catch { throw new Error(`Le fichier ${file} n'est pas un JSON valide.`); }
}

export function parseQuizFile(file: string, data: unknown) {
  const r = quizFileSchema.safeParse(data);
  if (!r.success) throw issue(file, r.error);
  return r.data;
}

export const quizBankQuery = queryOptions({
  queryKey: ["quiz-bank"],
  queryFn: async () => {
    const idx = quizIndexSchema.safeParse(await getJson("data/quiz/index.json"));
    if (!idx.success) throw issue("data/quiz/index.json", idx.error);
    const files = await Promise.all(idx.data.fichiers.map(async (f) => parseQuizFile(`data/quiz/${f}`, await getJson(`data/quiz/${f}`))));
    const seen = new Set<string>();
    for (const f of files) for (const q of f.questions) {
      if (seen.has(q.id)) throw new Error(`Identifiant de question en double « ${q.id} » (document ${f.document}).`);
      seen.add(q.id);
    }
    return { questions: files.flatMap((f) => f.questions), exemple: files.some((f) => f.exemple) };
  },
  staleTime: 5 * 60_000,
});

export interface QuizOptions { documents: string[]; niveaux: Niveau[]; types: QuestionType[]; nombre: number }

export function selectQuestions(all: readonly Question[], o: QuizOptions, rand: () => number = Math.random): Question[] {
  const pool = all.filter((q) => o.documents.includes(q.document) && o.niveaux.includes(q.niveau) && o.types.includes(q.type));
  return shuffle(pool, rand).slice(0, Math.max(1, o.nombre));
}

export type Answer = number | number[] | boolean | string | null;

export const normalize = (s: string) => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

export function isCorrect(q: Question, a: Answer): boolean {
  switch (q.type) {
    case "qcm-unique": return a === q.reponse;
    case "vrai-faux": return a === q.reponse;
    case "qcm-multiple": {
      if (!Array.isArray(a)) return false;
      const want = [...new Set(q.reponses)].sort(), got = [...new Set(a)].sort();
      return want.length === got.length && want.every((v, i) => v === got[i]);
    }
    case "reponse-courte": return typeof a === "string" && a.trim() !== "" && q.reponsesAcceptees.some((r) => normalize(r) === normalize(a));
  }
}

export function correctLabel(q: Question): string {
  switch (q.type) {
    case "qcm-unique": return q.choix[q.reponse] ?? "";
    case "qcm-multiple": return q.reponses.map((i) => q.choix[i] ?? "").join(" ; ");
    case "vrai-faux": return q.reponse ? "Vrai" : "Faux";
    case "reponse-courte": return q.reponsesAcceptees[0] ?? "";
  }
}
