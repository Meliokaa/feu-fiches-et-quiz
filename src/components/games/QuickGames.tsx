import { useSuspenseQuery } from "@tanstack/react-query";
import { useRef } from "react";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { assetUrl } from "@/lib/content";
import { gameQuery, triageCategories, type QuickGameId } from "@/lib/games/content";
import { ORDER_ERROR_PENALTY_SECONDS, ORDER_ROUND_COUNT, ORDER_ROUND_SECONDS, buildOptions, selectOrderRounds, shuffle } from "@/lib/games/scoring";
import { bilanCategoryIndex } from "@/lib/games/bilan";
import { MediaBox } from "./shared/GameEnd";
import { OrderGame } from "./shared/OrderGame";
import { RapidGame, type RapidRound } from "./shared/RapidGame";

const img = (p?: string) => (p ? (/^https?:/.test(p) ? p : assetUrl(p)) : undefined);

// Cycles through a shuffled deck so items don't repeat until all were seen.
function useDeck<T>(items: readonly T[]) {
  const deck = useRef<T[]>([]);
  return () => {
    if (deck.current.length === 0) deck.current = shuffle(items);
    const item = deck.current.pop();
    if (item === undefined) throw new Error("Le contenu du jeu est vide.");
    return item;
  };
}

function VraiFaux() {
  const { data } = useSuspenseQuery(gameQuery("vrai-faux"));
  const draw = useDeck(data.affirmations);
  return <Wrap exemple={data.exemple}><RapidGame game="vrai-faux" duree={data.duree} rules="Répondez à un maximum d'affirmations. Chaque bonne réponse d'affilée augmente le bonus de série ; une erreur le remet à zéro." nextRound={(): RapidRound => { const a = draw(); return { prompt: a.texte, options: ["Vrai", "Faux"], answer: a.reponse ? 0 : 1, explication: a.explication }; }} /></Wrap>;
}

function Raccord() {
  const { data } = useSuspenseQuery(gameQuery("raccord-mystere"));
  const draw = useDeck(data.materiels);
  const noms = data.materiels.map((m) => m.nom);
  return <Wrap exemple={data.exemple}><RapidGame game="raccord-mystere" duree={data.duree} columns={1} rules="Photos extraites du GTO Établissements et techniques d’extinction : identifiez le matériel ou le montage photographié. Bonus de série pour les bonnes réponses d’affilée." nextRound={() => { const m = draw(); return { prompt: <MediaBox image={img(m.image)} fallback={`Photo à ajouter (${m.id})`} />, ...buildOptions(m.nom, noms), explication: m.source }; }} /></Wrap>;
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
  return <Wrap exemple={data.exemple}><RapidGame game="triage" duree={data.duree} columns={1} rules="Tri secouriste en SMV selon l’annexe 1 de la consigne 2016-11 : blessé grave, blessé léger, indemne ou décès suspecté. Une victime marchante nécessite un tri secondaire. Cas pédagogiques dérivés du logigramme historique, sans inventer de constantes." nextRound={() => { const v = draw(); return { prompt: v.description, options: [...triageCategories], answer: triageCategories.indexOf(v.categorie), explication: v.source }; }} /></Wrap>;
}

function Bilan() {
  const { data } = useSuspenseQuery(gameQuery("bilan-suap"));
  const draw = useDeck(data.actions);
  return <Wrap exemple={data.exemple}><RapidGame game="bilan-suap" duree={data.duree} columns={1} rules="Classez chaque action dans le bilan correspondant en touchant sa catégorie ou en y glissant l'action. La surveillance et la transmission peuvent intervenir dès l'urgence vitale." nextRound={() => {
    const action = draw();
    return { prompt: action.label, dragLabel: action.id, options: data.categories.map((c) => c.label), answer: bilanCategoryIndex(data, action), explication: action.source };
  }} /></Wrap>;
}

function Etablissement() {
  const { data } = useSuspenseQuery(gameQuery("etablissement-express"));
  return <Wrap exemple={data.exemple}><OrderGame game="etablissement-express" rules={`${ORDER_ROUND_COUNT} manches de ${ORDER_ROUND_SECONDS} secondes. Chaque erreur retire ${ORDER_ERROR_PENALTY_SECONDS} secondes et coûte des points. Reconstituez le chemin hydraulique, de la prise d’eau à la lance, puis ajoutez les accessoires explicitement demandés par la mission. Le matériel est regroupé par famille. Ce n’est pas l’ordre des gestes de déploiement.`} makeRounds={() => selectOrderRounds(data.etablissements).map((e) => ({ titre: `${e.type} · ${e.nom}`, description: e.description, source: e.source, reuse: true, target: e.sequence, accessoires: e.accessoires, palette: shuffle(data.pieces) }))} /></Wrap>;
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
