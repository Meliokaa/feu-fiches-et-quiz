import type { QuickGameId } from "./content";

export interface GameInfo { id: QuickGameId; titre: string; description: string }

export const QUICK_GAMES: readonly GameInfo[] = [
  { id: "vrai-faux", titre: "Vrai / Faux 60 s", description: "Affirmations tirées des consignes, bonus de série." },
  { id: "bilan-suap", titre: "Bilan SUAP", description: "Remettez les étapes du bilan GO SSUAP dans l'ordre, au plus vite." },
  { id: "plaques-danger", titre: "Plaques danger", description: "Associez codes ONU et pictogrammes à leurs risques." },
  { id: "etablissement-express", titre: "Établissement express", description: "Construisez une LDT ou une LDV en glissant les pièces." },
  { id: "raccord-mystere", titre: "Raccord mystère", description: "Identifiez le matériel en photo, en mode rafale." },
  { id: "triage", titre: "Triage UA / UR", description: "Classez les victimes d'une tuerie de masse, contre la montre." },
];

export const findGame = (id: string) => QUICK_GAMES.find((g) => g.id === id);
