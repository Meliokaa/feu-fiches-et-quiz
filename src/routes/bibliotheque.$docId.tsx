import { useQuery, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ArrowLeft, Download, ExternalLink, Star } from "lucide-react";
import { useEffect } from "react";
import Markdown from "react-markdown";

import { ContentError } from "@/components/app/ContentError";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { GossuapFiche } from "@/components/app/GossuapFiche";
import { assetUrl, ficheQuery, libraryQuery, pdfUrl as buildPdfUrl } from "@/lib/content";
import { pushRecent, useStoredList } from "@/lib/history";

export const Route = createFileRoute("/bibliotheque/$docId")({
  loader: async ({ context, params }) => {
    const lib = await context.queryClient.ensureQueryData(libraryQuery);
    const doc = lib.documents.find((d) => d.id === params.docId);
    if (!doc) throw notFound();
    return { titre: doc.titre };
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.titre} – Révisions SP` },
          { name: "description", content: `Fiche de révision : ${loaderData.titre}` },
          { property: "og:title", content: `${loaderData.titre} – Révisions SP` },
          { property: "og:description", content: `Fiche de révision : ${loaderData.titre}` },
          { property: "og:type", content: "article" },
          { name: "twitter:card", content: "summary_large_image" },
        ]
      : [{ title: "Document – Révisions SP" }, { name: "robots", content: "noindex" }],
  }),
  errorComponent: ContentError,
  notFoundComponent: () => (
    <div className="space-y-3">
      <p className="font-semibold">Ce document n'existe pas.</p>
      <Link to="/bibliotheque" className="text-primary underline">Retour à la bibliothèque</Link>
    </div>
  ),
  component: DocPage,
});

function resolveImages(src: string | undefined) {
  if (!src) return src;
  return /^(https?:|data:)/.test(src) ? src : assetUrl(`documents/${src.replace(/^\.?\//, "")}`);
}

function DocPage() {
  const { docId } = Route.useParams();
  const { data: lib } = useSuspenseQuery(libraryQuery);
  const doc = lib.documents.find((d) => d.id === docId)!;
  const cat = lib.categories.find((c) => c.id === doc.categorie);
  const fiche = useQuery({ ...ficheQuery(doc.fiche ?? ""), enabled: !!doc.fiche });
  const { list: favs, toggle } = useStoredList("favorites");
  const isFav = favs.includes(doc.id);
  useEffect(() => pushRecent(doc.id), [doc.id]);
  const pdfUrl = doc.pdf ? buildPdfUrl(doc.pdf, lib.pdfBaseUrl) : null;

  return (
    <article className="space-y-4">
      <Link to="/bibliotheque" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-primary">
        <ArrowLeft className="h-4 w-4" aria-hidden /> Bibliothèque
      </Link>
      <header className="rounded-2xl border bg-card p-5">
        {cat && <p className="text-xs font-semibold uppercase tracking-wide text-primary">{cat.titre}</p>}
        <div className="mt-1 grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3">
          <h1 className="text-2xl font-extrabold leading-tight">{doc.titre}</h1>
          <button type="button" onClick={() => toggle(doc.id)} aria-pressed={isFav} aria-label={isFav ? "Retirer des favoris" : "Ajouter aux favoris"} className="rounded-full p-2 hover:bg-accent">
            <Star className={`h-5 w-5 ${isFav ? "fill-primary text-primary" : "text-muted-foreground"}`} aria-hidden />
          </button>
        </div>
        {doc.sousTitre && <p className="mt-1 text-muted-foreground">{doc.sousTitre}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {doc.version && <>Version : {doc.version}</>}
          {doc.version && doc.dateMaj && " · "}
          {doc.dateMaj && <>Mise à jour : {doc.dateMaj}</>}
        </p>
        <div className="mt-4 grid grid-cols-2 gap-2">
          {pdfUrl ? (
            <>
              <a href={pdfUrl} target="_blank" rel="noopener" className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-3 py-2.5 text-sm font-semibold text-primary-foreground">
                <ExternalLink className="h-4 w-4" aria-hidden /> Ouvrir le PDF
              </a>
              <a href={pdfUrl} download className="inline-flex items-center justify-center gap-2 rounded-lg border px-3 py-2.5 text-sm font-semibold">
                <Download className="h-4 w-4" aria-hidden /> Télécharger
              </a>
            </>
          ) : (
            <p className="col-span-2 rounded-lg bg-muted p-2.5 text-center text-sm text-muted-foreground">PDF pas encore déposé</p>
          )}
        </div>
      </header>
      {doc.exemple && <ExempleBanner />}
      {docId === "go-ssuap" && fiche.data ? <GossuapFiche text={fiche.data} pdfUrl={pdfUrl} /> : <div className="fiche rounded-2xl border bg-card p-5">
        {!doc.fiche && <p className="text-muted-foreground">La fiche de lecture de ce document n'est pas encore rédigée. Ouvrez le PDF ci-dessus.</p>}
        {doc.fiche && fiche.isPending && <p className="text-muted-foreground">Chargement de la fiche…</p>}
        {fiche.isError && <p className="text-destructive">Fiche introuvable : documents/{doc.fiche}</p>}
        {fiche.data && <Markdown urlTransform={(u) => resolveImages(u) ?? ""}>{fiche.data}</Markdown>}
      </div>}
    </article>
  );
}
