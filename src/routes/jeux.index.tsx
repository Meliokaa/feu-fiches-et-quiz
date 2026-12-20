import { createFileRoute, Link } from "@tanstack/react-router";
import { Flame, Gamepad2 } from "lucide-react";
import { QUICK_GAMES } from "@/lib/games/registry";

export const Route = createFileRoute("/jeux/")({
  head: () => ({
    meta: [
      { title: "Mini-jeux – Révisions SP" },
      { name: "description", content: "Mini-jeux de révision pour sapeurs-pompiers, avec scores." },
      { property: "og:title", content: "Mini-jeux – Révisions SP" },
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
      {QUICK_GAMES.map((g) => (
        <Link key={g.id} to="/jeux/$jeu" params={{ jeu: g.id }} className="flex gap-3 rounded-2xl border bg-card p-4 active:bg-muted">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-secondary-foreground"><Gamepad2 className="h-5 w-5" aria-hidden /></span>
          <span className="min-w-0">
            <span className="block font-bold">{g.titre}</span>
            <span className="block text-sm text-muted-foreground">{g.description}</span>
          </span>
        </Link>
      ))}
    </div>
  );
}
