import type { GameContent } from "./content";

// Each action has one context-specific category verified against the source document.
export function bilanCategoryIndex(data: GameContent<"bilan-suap">, action: GameContent<"bilan-suap">["actions"][number]): number {
  return data.categories.findIndex((c) => c.id === action.categorie);
}