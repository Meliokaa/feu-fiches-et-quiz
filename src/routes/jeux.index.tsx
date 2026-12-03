import { createFileRoute, Link } from "@tanstack/react-router";
import { Construction, Flame } from "lucide-react";

export const Route = createFileRoute("/jeux/")({
  head: () => ({
    meta: [
      { title: "Mini-jeux – Révision SP" },
      { name: "description", content: "Mini-jeux de révision pour sapeurs-pompiers, avec scores." },
      { property: "og:title", content: "Mini-jeux – Révision SP" },
      { property: "og:description", content: "Mini-jeux de révision pour sapeurs-pompiers, avec scores." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="space-y-4">
      <h1 className="text-2xl font-extrabold">Mini-jeux</h1>
      <Link to="/jeux/progression" className="flex gap-3 rounded-2xl border bg-card p-4 active:bg-muted">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground"><Flame className="h-5 w-5" aria-hidden /></span>
        <span className="min-w-0">
          <span className="block font-bold">Progression en milieu enfumé</span>
          <span className="block text-sm text-muted-foreground">Briefing, préparation, recherche et sauvetage d'une victime.</span>
        </span>
      </Link>
      <div className="flex items-center gap-2 rounded-2xl border border-dashed p-4 text-sm text-muted-foreground">
        <Construction className="h-4 w-4" aria-hidden /> Les autres jeux arrivent bientôt.
      </div>
    </div>
  );
}
