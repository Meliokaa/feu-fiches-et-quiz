import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronRight, Search, Star } from "lucide-react";
import { useMemo } from "react";

import { CategoryIcon } from "@/components/app/CategoryIcon";
import { ContentError } from "@/components/app/ContentError";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { libraryQuery, type LibraryDocument } from "@/lib/content";
import { useStoredList } from "@/lib/history";
import { filterDocuments } from "@/lib/library-filter";

export const Route = createFileRoute("/bibliotheque/")({
  validateSearch: (search: Record<string, unknown>): { q?: string | undefined; cat?: string | undefined } => ({
    ...(typeof search["q"] === "string" && search["q"] ? { q: search["q"] } : {}),
    ...(typeof search["cat"] === "string" && search["cat"] ? { cat: search["cat"] } : {}),
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(libraryQuery),
  head: () => ({
    meta: [
      { title: "Bibliothèque – Révisions SP" },
      { name: "description", content: "Doctrines nationales, départementales, consignes opérationnelles et secourisme." },
      { property: "og:title", content: "Bibliothèque – Révisions SP" },
      { property: "og:description", content: "Doctrines nationales, départementales, consignes opérationnelles et secourisme." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  errorComponent: ContentError,
  notFoundComponent: () => <p>Page introuvable.</p>,
  component: Bibliotheque,
});

function DocRow({ doc, fav }: { doc: LibraryDocument; fav: boolean }) {
  return (
    <Link to="/bibliotheque/$docId" params={{ docId: doc.id }} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-lg border bg-card p-3 hover:border-primary">
      <span className="min-w-0">
        <span className="flex flex-wrap items-center gap-2">
          <span className="truncate font-semibold">{doc.titre}</span>
          {fav && <Star className="h-3.5 w-3.5 shrink-0 fill-primary text-primary" aria-label="Favori" />}
          {doc.exemple && <ExempleBanner compact />}
        </span>
        {doc.sousTitre && <span className="block truncate text-sm text-muted-foreground">{doc.sousTitre}</span>}
      </span>
      <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
    </Link>
  );
}

function Bibliotheque() {
  const { data } = useSuspenseQuery(libraryQuery);
  const { q = "", cat } = Route.useSearch();
  const navigate = Route.useNavigate();
  const favs = useStoredList("favorites").list;
  const recents = useStoredList("recent").list;
  const docs = useMemo(() => filterDocuments(data.documents, q, cat), [data.documents, q, cat]);
  const byId = new Map(data.documents.map((d) => [d.id, d]));
  const recentDocs = recents.map((id) => byId.get(id)).filter((d): d is LibraryDocument => !!d).slice(0, 3);

  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-extrabold">Bibliothèque</h1>
      <label className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2.5 focus-within:ring-2 focus-within:ring-ring">
        <Search className="h-4 w-4 text-muted-foreground" aria-hidden />
        <input
          type="search"
          aria-label="Rechercher un document"
          placeholder="Rechercher (titre, mot-clé)…"
          className="w-full bg-transparent text-base outline-hidden"
          value={q}
          onChange={(e) => navigate({ to: ".", search: (p) => ({ ...p, q: e.target.value || undefined }), replace: true })}
        />
      </label>
      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1" role="group" aria-label="Filtrer par catégorie">
        <Link to="." search={(p) => ({ ...p, cat: undefined })} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${!cat ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
          Toutes
        </Link>
        {data.categories.map((c) => (
          <Link key={c.id} to="." search={(p) => ({ ...p, cat: c.id })} className={`shrink-0 rounded-full border px-3 py-1.5 text-sm font-medium ${cat === c.id ? "border-primary bg-primary text-primary-foreground" : "bg-card"}`}>
            {c.titre}
          </Link>
        ))}
      </div>

      {!q && !cat && recentDocs.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-bold uppercase tracking-wide text-muted-foreground">Consultés récemment</h2>
          <ul className="space-y-2">{recentDocs.map((d) => <li key={d.id}><DocRow doc={d} fav={favs.includes(d.id)} /></li>)}</ul>
        </section>
      )}

      {data.categories
        .filter((c) => !cat || c.id === cat)
        .map((c) => {
          const list = docs.filter((d) => d.categorie === c.id);
          if (q && list.length === 0) return null;
          return (
            <section key={c.id}>
              <div className="mb-2 flex items-center gap-3">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                  <CategoryIcon name={c.icone} className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="font-bold leading-tight">{c.titre}</h2>
                  <p className="text-xs text-muted-foreground">{list.length} document{list.length > 1 ? "s" : ""}</p>
                </div>
              </div>
              {list.length === 0 ? (
                <p className="rounded-lg border border-dashed p-3 text-sm text-muted-foreground">Aucun document pour l'instant.</p>
              ) : (
                <ul className="space-y-2">{list.map((d) => <li key={d.id}><DocRow doc={d} fav={favs.includes(d.id)} /></li>)}</ul>
              )}
            </section>
          );
        })}
      {q && docs.length === 0 && <p className="text-center text-muted-foreground">Aucun document ne correspond à « {q} ».</p>}
    </div>
  );
}
