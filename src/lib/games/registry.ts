import type { QuickGameId } from "./content";

export interface GameInfo { id: QuickGameId; titre: string; description: string }

export const QUICK_GAMES: readonly GameInfo[] = [
  { id: "vrai-faux", titre: "Vrai / Faux", description: "Affirmations tirées des consignes, bonus de série et de temps." },
  { id: "bilan-suap", titre: "Bilan SSUAP", description: "Classez chaque action dans le bilan correspondant, contre la montre." },
  { id: "plaques-danger", titre: "Plaques danger", description: "Associez codes ONU et pictogrammes à leurs risques." },
  { id: "etablissement-express", titre: "Établissement express", description: "Construisez une LDT ou une LDV en glissant les pièces." },
  { id: "raccord-mystere", titre: "Raccord mystère", description: "Identifiez le matériel en photo, en mode rafale." },
  { id: "triage", titre: "Tri secouriste en SMV", description: "Classez les situations selon le logigramme de la consigne multi-victimes." },
];

export const findGame = (id: string) => QUICK_GAMES.find((g) => g.id === id);
