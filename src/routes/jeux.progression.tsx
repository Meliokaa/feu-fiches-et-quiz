import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ChevronLeft } from "lucide-react";
import { ContentError } from "@/components/app/ContentError";
import { Progression } from "@/components/games/progression/Progression";
import { progressionQuery } from "@/lib/progression/content";

export const Route = createFileRoute("/jeux/progression")({
  head: () => ({
    meta: [
      { title: "Progression en milieu enfumé – Révisions SP" },
      { name: "description", content: "Simulez une recherche de victime en milieu vicié : préparation, progression à la paroi, sauvetage." },
      { property: "og:title", content: "Progression en milieu enfumé – Révisions SP" },
      { property: "og:description", content: "Simulez une recherche de victime en milieu vicié : préparation, progression à la paroi, sauvetage." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(progressionQuery),
  errorComponent: ContentError,
  notFoundComponent: () => <p>Jeu introuvable.</p>,
  component: Page,
});

function Page() {
  const { data } = useSuspenseQuery(progressionQuery);
  return (
    <div className="space-y-4">
      <Link to="/jeux" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground"><ChevronLeft className="h-4 w-4" aria-hidden />Mini-jeux</Link>
      <h1 className="text-2xl font-extrabold">Progression en milieu enfumé</h1>
      <Progression content={data} />
    </div>
  );
}
