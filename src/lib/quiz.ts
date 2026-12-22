import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";
import { assetUrl } from "./content";
import { niveaux, questionSchema, type Question } from "./quiz-schema";
import { shuffle } from "./games/scoring";

// Prepared question files: data/quiz/index.json lists one file per document.
export const quizIndexSchema = z.object({ fichiers: z.array(z.string().min(1)).min(1) });
export const quizFileSchema = z.object({ document: z.string().min(1), exemple: z.boolean().default(false), themes: z.array(z.object({ id: z.string().min(1), titre: z.string().min(1) })).default([]), questions: z.array(questionSchema).min(1) })
  .superRefine((f, ctx) => {
    const themeIds = new Set(f.themes.map((t) => t.id));
    f.questions.forEach((q, i) => {
      if (f.themes.length > 0 && (!q.theme || !themeIds.has(q.theme))) ctx.addIssue({ code: "custom", path: ["questions", i, "theme"], message: "doit être l'un des thèmes déclarés dans « themes »" });
      if (q.document !== f.document) ctx.addIssue({ code: "custom", path: ["questions", i, "document"], message: `doit valoir « ${f.document} »` });
      if (q.type === "qcm-unique" && (q.reponse < 0 || q.reponse >= q.choix.length)) ctx.addIssue({ code: "custom", path: ["questions", i, "reponse"], message: "index hors des choix" });
      if (q.type === "qcm-multiple" && q.reponses.some((r) => r < 0 || r >= q.choix.length)) ctx.addIssue({ code: "custom", path: ["questions", i, "reponses"], message: "index hors des choix" });
    });
  });

export const types = ["qcm-unique", "qcm-multiple", "vrai-faux", "reponse-courte"] as const;
export type QuestionType = (typeof types)[number];
export type Niveau = (typeof niveaux)[number];
export const typeLabels: Record<QuestionType, string> = { "qcm-unique": "QCM une réponse", "qcm-multiple": "QCM plusieurs réponses", "vrai-faux": "Vrai / Faux", "reponse-courte": "Réponse courte" };
export const niveauLabels: Record<Niveau, string> = { facile: "Facile", modere: "Modéré", difficile: "Difficile", hardcore: "Hardcore", cauchemar: "Cauchemar" };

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
    const themes: Record<string, QuizTheme[]> = {};
    for (const f of files) if (f.themes.length > 0) themes[f.document] = f.themes;
    return { questions: files.flatMap((f) => f.questions), exemple: files.some((f) => f.exemple), themes };
  },
  staleTime: 5 * 60_000,
});

export interface QuizTheme { id: string; titre: string }
// `themes` narrows a document to the listed chapters; a document without an entry keeps all its questions.
export interface QuizOptions { documents: string[]; niveaux: Niveau[]; types: QuestionType[]; nombre: number; themes?: Record<string, string[]> }

export function matchesOptions(q: Question, o: Omit<QuizOptions, "nombre">): boolean {
  if (!o.documents.includes(q.document) || !o.niveaux.includes(q.niveau) || !o.types.includes(q.type)) return false;
  const chosen = o.themes?.[q.document];
  return chosen === undefined || (q.theme !== undefined && chosen.includes(q.theme));
}

export function selectQuestions(all: readonly Question[], o: QuizOptions, rand: () => number = Math.random): Question[] {
  const pool = all.filter((q) => matchesOptions(q, o));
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

// Print-sheet editing: swap one question for another unused one drawn from the pool built with the sheet's own settings.
export function redrawQuestion(pool: readonly Question[], current: readonly Question[], index: number, rand: () => number = Math.random): Question[] | null {
  const used = new Set(current.map((q) => q.id));
  const next = shuffle(pool.filter((q) => !used.has(q.id)), rand)[0];
  if (!next || !current[index]) return null;
  return current.map((q, i) => (i === index ? next : q));
}

// A question written by the user in the print sheet: first the question, then its answer and justification in the answer key.
export interface CustomDraft { type: QuestionType; enonce: string; choix: string[]; bonnes: number[]; vrai: boolean; reponseCourte: string; explication: string }
export const emptyCustomDraft: CustomDraft = { type: "qcm-unique", enonce: "", choix: ["", "", ""], bonnes: [], vrai: true, reponseCourte: "", explication: "" };
const isQcm = (t: QuestionType) => t === "qcm-unique" || t === "qcm-multiple";
export const cleanChoices = (d: CustomDraft): string[] => d.choix.map((c) => c.trim()).filter((c) => c !== "");

export function customQuestionError(d: CustomDraft, step: "question" | "corrige"): string | null {
  if (d.enonce.trim() === "") return "Écrivez l'énoncé de la question.";
  if (isQcm(d.type) && cleanChoices(d).length < 2) return "Indiquez au moins deux choix.";
  if (step === "question") return null;
  if (d.type === "qcm-unique" && d.bonnes.length !== 1) return "Sélectionnez la bonne réponse.";
  if (d.type === "qcm-multiple" && d.bonnes.length < 1) return "Sélectionnez la ou les bonnes réponses.";
  if (d.type === "reponse-courte" && d.reponseCourte.trim() === "") return "Indiquez la réponse attendue.";
  if (d.explication.trim() === "") return "Ajoutez une justification.";
  return null;
}

// Expects a draft that passed customQuestionError(d, "corrige") with `bonnes` indexing cleanChoices(d).
export function buildCustomQuestion(d: CustomDraft, id: string, document: string): Question {
  const base = { id, document, niveau: "modere" as const, enonce: d.enonce.trim(), explication: d.explication.trim(), source: "" };
  switch (d.type) {
    case "qcm-unique": return { ...base, type: d.type, choix: cleanChoices(d), reponse: d.bonnes[0] ?? 0 };
    case "qcm-multiple": return { ...base, type: d.type, choix: cleanChoices(d), reponses: [...d.bonnes].sort((a, b) => a - b) };
    case "vrai-faux": return { ...base, type: d.type, reponse: d.vrai };
    case "reponse-courte": return { ...base, type: d.type, reponsesAcceptees: [d.reponseCourte.trim()] };
  }
}
