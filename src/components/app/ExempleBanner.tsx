import { TriangleAlert } from "lucide-react";

export function ExempleBanner({ compact = false }: { compact?: boolean }) {
  if (compact)
    return <span className="inline-flex rounded bg-warning px-1.5 py-0.5 text-[10px] font-bold uppercase text-warning-foreground">Exemple – à remplacer</span>;
  return (
    <div role="note" className="flex items-start gap-2 rounded-lg bg-warning p-3 text-sm font-semibold text-warning-foreground">
      <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
      EXEMPLE – À REMPLACER : ce contenu n'est pas un document officiel.
    </div>
  );
}
