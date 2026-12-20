import { Link } from "@tanstack/react-router";
import { BookOpen, Flame, Gamepad2, Home, ListChecks } from "lucide-react";
import type { ReactNode } from "react";

const tabs = [
  { to: "/", label: "Accueil", icon: Home, exact: true },
  { to: "/bibliotheque", label: "Bibliothèque", icon: BookOpen, exact: false },
  { to: "/quiz", label: "Quiz", icon: ListChecks, exact: false },
  { to: "/jeux", label: "Jeux", icon: Gamepad2, exact: false },
] as const;

export function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background font-sans text-foreground">
      <header className="sticky top-0 z-20 border-b bg-card/95 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-3xl items-center gap-2 px-4">
          <span className="flex h-8 w-8 items-center justify-center rounded-md bg-primary text-primary-foreground">
            <Flame className="h-5 w-5" aria-hidden />
          </span>
          <Link to="/" className="font-extrabold tracking-tight">
            Révisions SP
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-5">{children}</main>
      <nav aria-label="Navigation principale" className="fixed inset-x-0 bottom-0 z-20 border-t bg-card pb-[env(safe-area-inset-bottom)]">
        <ul className="mx-auto grid max-w-3xl grid-cols-4">
          {tabs.map((t) => (
            <li key={t.to}>
              <Link
                to={t.to}
                activeOptions={{ exact: t.exact }}
                className="flex flex-col items-center gap-1 py-2.5 text-xs font-medium text-muted-foreground data-[status=active]:text-primary"
              >
                <t.icon className="h-5 w-5" aria-hidden />
                {t.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
