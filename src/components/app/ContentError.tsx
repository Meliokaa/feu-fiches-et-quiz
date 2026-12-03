import { useRouter, type ErrorComponentProps } from "@tanstack/react-router";

export function ContentError({ error, reset }: ErrorComponentProps) {
  const router = useRouter();
  return (
    <div className="rounded-lg border border-destructive/40 bg-card p-4">
      <h2 className="font-bold text-destructive">Contenu illisible</h2>
      <p className="mt-1 text-sm">{error instanceof Error ? error.message : "Erreur de chargement."}</p>
      <button className="mt-3 rounded-md bg-primary px-3 py-2 text-sm font-medium text-primary-foreground" onClick={() => { router.invalidate(); reset(); }}>
        Réessayer
      </button>
    </div>
  );
}
