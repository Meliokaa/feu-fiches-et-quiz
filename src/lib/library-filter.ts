import type { LibraryDocument } from "./content";

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().trim();

export function filterDocuments(docs: LibraryDocument[], q: string, cat?: string): LibraryDocument[] {
  const nq = normalize(q);
  return docs.filter((d) => {
    if (cat && d.categorie !== cat) return false;
    if (!nq) return true;
    return [d.titre, d.sousTitre, ...d.motsCles].some((t) => normalize(t).includes(nq));
  });
}
