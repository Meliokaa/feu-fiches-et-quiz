import { createFileRoute, Link, notFound } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ContentError } from "@/components/app/ContentError";
import { QuickGame } from "@/components/games/QuickGames";
import { gameQuery } from "@/lib/games/content";
import { findGame } from "@/lib/games/registry";

export const Route = createFileRoute("/jeux/$jeu")({
  loader: async ({ context, params }) => {
    const g = findGame(params.jeu);
    if (!g) throw notFound();
    await context.queryClient.ensureQueryData(gameQuery(g.id));
    return g;
  },
  head: ({ loaderData }) => {
    const t = loaderData ? `${loaderData.titre} – Révisions SP` : "Mini-jeu – Révisions SP";
    const d = loaderData?.description ?? "Mini-jeu de révision pour sapeurs-pompiers.";
    return { meta: [{ title: t }, { name: "description", content: d }, { property: "og:title", content: t }, { property: "og:description", content: d }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary_large_image" }] };
  },
  errorComponent: ContentError,
  notFoundComponent: () => <p>Jeu introuvable.</p>,
  component: Page,
});

function Page() {
  const g = Route.useLoaderData();
  return (
    <div className="space-y-4">
      <Link to="/jeux" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground"><ChevronLeft className="h-4 w-4" aria-hidden />Mini-jeux</Link>
      <h1 className="text-2xl font-extrabold">{g.titre}</h1>
      <QuickGame key={g.id} id={g.id} />
    </div>
  );
}
