import { useSuspenseQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { assetUrl } from "@/lib/content";
import { gameQuery, type QuickGameId } from "@/lib/games/content";
import { buildOptions, shuffle } from "@/lib/games/scoring";
import { MediaBox } from "./shared/GameEnd";
import { OrderGame } from "./shared/OrderGame";
import { RapidGame, type RapidRound } from "./shared/RapidGame";

const img = (p?: string) => (p ? (/^https?:/.test(p) ? p : assetUrl(p)) : undefined);

// Cycles through a shuffled deck so items don't repeat until all were seen.
function useDeck<T>(items: readonly T[]) {
  const deck = useRef<T[]>([]);
  return () => { if (deck.current.length === 0) deck.current = shuffle(items); return deck.current.pop()!; };
}

function VraiFaux() {
  const { data } = useSuspenseQuery(gameQuery("vrai-faux"));
  const draw = useDeck(data.affirmations);
  return <Wrap exemple={data.exemple}><RapidGame game="vrai-faux" duree={data.duree} rules={`${data.duree} secondes pour répondre à un maximum d'affirmations. Chaque bonne réponse d'affilée augmente le bonus de série ; une erreur le remet à zéro.`} nextRound={(): RapidRound => { const a = draw(); return { prompt: a.texte, options: ["Vrai", "Faux"], answer: a.reponse ? 0 : 1, explication: a.explication }; }} /></Wrap>;
}

function Raccord() {
  const { data } = useSuspenseQuery(gameQuery("raccord-mystere"));
  const draw = useDeck(data.materiels);
  const noms = data.materiels.map((m) => m.nom);
  return <Wrap exemple={data.exemple}><RapidGame game="raccord-mystere" duree={data.duree} columns={1} rules="Une photo s'affiche : identifiez le matériel le plus vite possible. Bonus de série pour les bonnes réponses d'affilée." nextRound={() => { const m = draw(); return { prompt: <MediaBox image={img(m.image)} fallback={`Photo à ajouter (${m.id})`} />, ...buildOptions(m.nom, noms) }; }} /></Wrap>;
}

function Plaques() {
  const { data } = useSuspenseQuery(gameQuery("plaques-danger"));
  const draw = useDeck(data.elements);
  const risques = data.elements.map((e) => e.risque);
  return <Wrap exemple={data.exemple}><RapidGame game="plaques-danger" duree={data.duree} columns={1} rules="Un code ONU ou un pictogramme s'affiche : choisissez le risque correspondant. Bonus de série pour les bonnes réponses d'affilée." nextRound={() => {
    const e = draw();
    const prompt = e.type === "onu"
      ? <div className="space-y-2"><p className="text-xs uppercase text-muted-foreground">Code ONU</p><p className="mx-auto w-fit rounded border-4 border-foreground bg-warning px-6 py-3 font-mono text-3xl text-warning-foreground">{e.libelle}</p></div>
      : <div className="space-y-2"><p className="text-xs uppercase text-muted-foreground">Pictogramme</p><MediaBox image={img(e.image)} fallback={e.libelle} /></div>;
    return { prompt, ...buildOptions(e.risque, risques) };
  }} /></Wrap>;
}

function Triage() {
  const { data } = useSuspenseQuery(gameQuery("triage"));
  const draw = useDeck(data.victimes);
  return <Wrap exemple={data.exemple}><RapidGame game="triage" duree={data.duree} rules="Afflux de victimes : classez chacune en UA (urgence absolue) ou UR (urgence relative) avant la fin du chrono. Bonus de série pour les bonnes réponses d'affilée." nextRound={() => { const v = draw(); return { prompt: v.description, options: ["UA", "UR"], answer: v.categorie === "UA" ? 0 : 1 }; }} /></Wrap>;
}

function Bilan() {
  const { data } = useSuspenseQuery(gameQuery("bilan-suap"));
  return <Wrap exemple={data.exemple}><OrderGame game="bilan-suap" rules={`${data.manches} manches : remettez les étapes du bilan dans l'ordre le plus vite possible, en les touchant ou en les glissant dans la zone. Chaque erreur coûte des points.`} makeRounds={() => Array.from({ length: data.manches }, () => ({ titre: "Bilan (GO SSUAP)", reuse: false, target: data.etapes.map((e) => e.id), palette: shuffle(data.etapes.map((e) => ({ id: e.id, label: `${e.lettre} – ${e.label}` }))) }))} /></Wrap>;
}

function Etablissement() {
  const { data } = useSuspenseQuery(gameQuery("etablissement-express"));
  return <Wrap exemple={data.exemple}><OrderGame game="etablissement-express" rules="Construisez chaque établissement dans l'ordre, de l'engin jusqu'à la lance, en glissant les pièces dans la zone (ou en les touchant). Contre la montre : chaque erreur coûte des points." makeRounds={() => shuffle(data.etablissements).map((e) => ({ titre: `${e.type} · ${e.nom}`, reuse: true, target: e.sequence, palette: shuffle(data.pieces) }))} /></Wrap>;
}

function Wrap({ exemple, children }: { exemple: boolean; children: React.ReactNode }) {
  return <div className="space-y-4">{exemple && <ExempleBanner />}{children}</div>;
}

export function QuickGame({ id }: { id: QuickGameId }) {
  switch (id) {
    case "vrai-faux": return <VraiFaux />;
    case "raccord-mystere": return <Raccord />;
    case "plaques-danger": return <Plaques />;
    case "triage": return <Triage />;
    case "bilan-suap": return <Bilan />;
    case "etablissement-express": return <Etablissement />;
  }
}
