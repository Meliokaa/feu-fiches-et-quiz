import { queryOptions } from "@tanstack/react-query";
import { z } from "zod";

// Content lives in /public and is fetched at runtime so it can be edited on GitHub without code.
export function assetUrl(path: string): string {
  const base = import.meta.env.BASE_URL || "/";
  return (base.endsWith("/") ? base : base + "/") + path.replace(/^\/+/, "");
}

export const categorySchema = z.object({
  id: z.string().min(1),
  titre: z.string().min(1),
  description: z.string().default(""),
  icone: z.string().default("book"),
});

export const documentSchema = z.object({
  id: z.string().min(1),
  categorie: z.string().min(1),
  titre: z.string().min(1),
  sousTitre: z.string().default(""),
  motsCles: z.array(z.string()).default([]),
  fiche: z.string().min(1).optional(),
  pdf: z.string().optional(),
  version: z.string().default(""),
  dateMaj: z.string().default(""),
  exemple: z.boolean().default(false),
});

export const librarySchema = z
  .object({ pdfBaseUrl: z.string().url().optional(), categories: z.array(categorySchema), documents: z.array(documentSchema) })
  .superRefine((lib, ctx) => {
    const cats = new Set(lib.categories.map((c) => c.id));
    const ids = new Set<string>();
    lib.documents.forEach((d, i) => {
      if (!cats.has(d.categorie))
        ctx.addIssue({ code: "custom", path: ["documents", i, "categorie"], message: `catégorie inconnue « ${d.categorie} »` });
      if (ids.has(d.id))
        ctx.addIssue({ code: "custom", path: ["documents", i, "id"], message: `identifiant en double « ${d.id} »` });
      ids.add(d.id);
    });
  });

export type Library = z.infer<typeof librarySchema>;
export type LibraryDocument = z.infer<typeof documentSchema>;

// PDFs may be absolute URLs, keys under the library's pdfBaseUrl (Cloudflare R2), or files in /public/documents.
export function pdfUrl(pdf: string, pdfBaseUrl?: string): string {
  if (/^https?:\/\//.test(pdf)) return pdf;
  const encoded = pdf.split("/").map(encodeURIComponent).join("/");
  if (pdfBaseUrl) return (pdfBaseUrl.endsWith("/") ? pdfBaseUrl : pdfBaseUrl + "/") + encoded;
  return assetUrl(`documents/${encoded}`);
}

export function parseLibrary(data: unknown, file = "data/library.json"): Library {
  const r = librarySchema.safeParse(data);
  if (!r.success) {
    const first = r.error.issues[0];
    const where = first ? first.path.join(".") : "";
    throw new Error(`Le fichier ${file} contient une erreur${where ? ` (${where})` : ""} : ${first?.message ?? "format invalide"}`);
  }
  return r.data;
}

async function fetchText(path: string): Promise<string> {
  const res = await fetch(assetUrl(path));
  if (!res.ok) throw new Error(`Fichier introuvable : ${path}`);
  return res.text();
}

export const libraryQuery = queryOptions({
  queryKey: ["library"],
  queryFn: async () => {
    const text = await fetchText("data/library.json");
    let json: unknown;
    try {
      json = JSON.parse(text);
    } catch {
      throw new Error("Le fichier data/library.json n'est pas un JSON valide.");
    }
    return parseLibrary(json);
  },
  staleTime: 5 * 60_000,
});

export const ficheQuery = (fiche: string) =>
  queryOptions({
    queryKey: ["fiche", fiche],
    queryFn: () => fetchText(`documents/${fiche}`),
    staleTime: 5 * 60_000,
  });
