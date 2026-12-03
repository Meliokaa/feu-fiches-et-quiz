import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

export const Route = createFileRoute("/jeux")({
  head: () => ({
    meta: [
      { title: "Mini-jeux – Révision SP" },
      { name: "description", content: "Les mini-jeux arrivent bientôt." },
      { property: "og:title", content: "Mini-jeux – Révision SP" },
      { property: "og:description", content: "Les mini-jeux arrivent bientôt." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Page,
});

function Page() {
  return (
    <div className="flex flex-col items-center rounded-2xl border bg-card p-10 text-center">
      <Construction className="h-10 w-10 text-primary" aria-hidden />
      <h1 className="mt-3 text-2xl font-extrabold">Mini-jeux</h1>
      <p className="mt-1 text-muted-foreground">Bientôt disponible. Les mini-jeux arrivent bientôt.</p>
    </div>
  );
}
