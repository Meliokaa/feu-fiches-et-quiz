import { createFileRoute, Link } from "@tanstack/react-router";
import { BookOpen, ChevronRight, Gamepad2, ListChecks } from "lucide-react";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Révisions SP – Accueil" },
      { name: "description", content: "Réviser les doctrines, consignes et le secourisme sapeurs-pompiers sur téléphone." },
      { property: "og:title", content: "Révisions SP – Accueil" },
      { property: "og:description", content: "Réviser les doctrines, consignes et le secourisme sapeurs-pompiers sur téléphone." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const sections = [
  { to: "/bibliotheque", titre: "Bibliothèque", texte: "Doctrines, consignes et secourisme, à lire ou télécharger.", icon: BookOpen, dispo: true },
  { to: "/quiz", titre: "Quiz", texte: "Testez-vous sur un ou plusieurs documents.", icon: ListChecks, dispo: true },
  { to: "/jeux", titre: "Mini-jeux", texte: "Sept jeux chronométrés pour réviser autrement.", icon: Gamepad2, dispo: false },
] as const;

function Index() {
  return (
    <div className="space-y-6">
      <section className="rounded-2xl bg-primary p-6 text-primary-foreground">
        <p className="text-xs font-semibold uppercase tracking-widest opacity-80">Sapeurs-pompiers</p>
        <h1 className="mt-1 text-3xl font-extrabold leading-tight">Révisez où que vous soyez.</h1>
        <p className="mt-2 text-sm opacity-90">Tous vos documents opérationnels, des quiz et des jeux, dans votre poche.</p>
      </section>
      <ul className="space-y-3">
        {sections.map((s) => (
          <li key={s.to}>
            <Link to={s.to} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-4 rounded-xl border bg-card p-4 transition-colors hover:border-primary">
              <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-accent text-accent-foreground">
                <s.icon className="h-5 w-5" aria-hidden />
              </span>
              <span className="min-w-0">
                <span className="flex items-center gap-2 font-bold">
                  {s.titre}
                  {!s.dispo && <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-semibold uppercase text-muted-foreground">Bientôt</span>}
                </span>
                <span className="block text-sm text-muted-foreground">{s.texte}</span>
              </span>
              <ChevronRight className="h-5 w-5 shrink-0 text-muted-foreground" aria-hidden />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
