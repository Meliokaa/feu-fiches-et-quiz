import { createFileRoute } from "@tanstack/react-router";
import { Construction } from "lucide-react";

export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Quiz – Révision SP" },
      { name: "description", content: "Les quiz arrivent à l'étape suivante." },
      { property: "og:title", content: "Quiz – Révision SP" },
      { property: "og:description", content: "Les quiz arrivent à l'étape suivante." },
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
      <h1 className="mt-3 text-2xl font-extrabold">Quiz</h1>
      <p className="mt-1 text-muted-foreground">Bientôt disponible. Les quiz arrivent à l'étape suivante.</p>
    </div>
  );
}
