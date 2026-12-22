import { useEffect, useMemo, useRef, useState } from "react";
import { CheckCircle2, Pencil, Plus, Printer, RefreshCw, Trash2, XCircle } from "lucide-react";
import { ExempleBanner } from "@/components/app/ExempleBanner";
import { Button } from "@/components/ui/button";
import type { Library } from "@/lib/content";
import type { Question } from "@/lib/quiz-schema";
import { niveaux } from "@/lib/quiz-schema";
import { buildCustomQuestion, correctLabel, customQuestionError, emptyCustomDraft, isCorrect, redrawQuestion, type CustomDraft, matchesOptions, niveauLabels, selectQuestions, typeLabels, types, type Answer, type Niveau, type QuestionType, type QuizTheme } from "@/lib/quiz";

type Phase = { name: "setup" } | { name: "play"; qs: Question[]; i: number; answers: Answer[]; checked: boolean } | { name: "result"; qs: Question[]; answers: Answer[] } | { name: "print"; qs: Question[]; corrige: boolean; pool: Question[] };

const chip = "rounded-full border px-3 py-1.5 text-sm font-medium aria-pressed:border-primary aria-pressed:bg-primary aria-pressed:text-primary-foreground";
const btn = "w-full rounded-lg bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50";
const toggle = <T,>(list: T[], v: T) => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

export function Quiz({ library, questions, exemple, themes }: { library: Library; questions: Question[]; exemple: boolean; themes: Record<string, QuizTheme[]> }) {
  const counts = useMemo(() => { const m = new Map<string, number>(); questions.forEach((q) => m.set(q.document, (m.get(q.document) ?? 0) + 1)); return m; }, [questions]);
  const docs = library.documents.filter((d) => counts.has(d.id));
  const [sel, setSel] = useState<string[]>([]);
  const [nv, setNv] = useState<Niveau[]>([...niveaux]);
  const [tp, setTp] = useState<QuestionType[]>([...types]);
  const [nombre, setNombre] = useState(10);
  const [phase, setPhase] = useState<Phase>({ name: "setup" });
  // Chapters left out, per document: every chapter is included until the user removes it.
  const [off, setOff] = useState<Record<string, string[]>>({});
  const chosenThemes: Record<string, string[]> = {};
  for (const [doc, list] of Object.entries(themes)) chosenThemes[doc] = list.map((t) => t.id).filter((id) => !(off[doc] ?? []).includes(id));
  const filters = { documents: sel, niveaux: nv, types: tp, themes: chosenThemes };
  const available = questions.filter((q) => matchesOptions(q, filters)).length;
  const make = () => selectQuestions(questions, { ...filters, nombre });
  const themeCount = (doc: string, id: string) => questions.filter((q) => q.document === doc && q.theme === id && nv.includes(q.niveau) && tp.includes(q.type)).length;
  const titre = (id: string) => library.documents.find((d) => d.id === id)?.titre ?? id;
  const currentQuestion = phase.name === "play" ? phase.qs[phase.i] : undefined;

  if (phase.name === "print") return <PrintSheet qs={phase.qs} corrige={phase.corrige} pool={phase.pool} document={phase.pool[0]?.document ?? ""} titre={titre} onChange={(qs) => setPhase({ ...phase, qs })} onBack={() => setPhase({ name: "setup" })} onToggle={() => setPhase({ ...phase, corrige: !phase.corrige })} />;
  if (phase.name === "play" && currentQuestion) return <Play key={phase.i} q={currentQuestion} index={phase.i} total={phase.qs.length} titre={titre} checked={phase.checked} answer={phase.answers[phase.i] ?? null}
    onAnswer={(a) => { const answers = [...phase.answers]; answers[phase.i] = a; setPhase({ ...phase, answers }); }}
    onCheck={() => setPhase({ ...phase, checked: true })}
    onSkip={() => { const answers = [...phase.answers]; answers[phase.i] = null; setPhase({ ...phase, answers, checked: true }); }}
    onNext={() => phase.i + 1 < phase.qs.length ? setPhase({ ...phase, i: phase.i + 1, checked: false }) : setPhase({ name: "result", qs: phase.qs, answers: phase.answers })} />;
  if (phase.name === "result") {
    const ok = phase.qs.filter((q, i) => isCorrect(q, phase.answers[i] ?? null)).length;
    return (
      <div className="space-y-4">
        <div className="rounded-xl border bg-card p-5 text-center">
          <p className="text-sm font-semibold uppercase text-muted-foreground">Résultat</p>
          <p className="mt-1 text-5xl font-extrabold text-primary tabular-nums">{ok}/{phase.qs.length}</p>
          <p className="text-sm text-muted-foreground">{Math.round((ok / phase.qs.length) * 100)} % de bonnes réponses</p>
        </div>
        <ol className="space-y-2">
          {phase.qs.map((q, i) => { const good = isCorrect(q, phase.answers[i] ?? null); return (
            <li key={q.id} className="rounded-lg border bg-card p-4 text-sm">
              <p className="flex gap-2 font-semibold">{good ? <CheckCircle2 className="h-4 w-4 shrink-0 text-chart-2" aria-label="Juste" /> : <XCircle className="h-4 w-4 shrink-0 text-destructive" aria-label="Faux" />}{q.enonce}</p>
              <p className="mt-2 text-muted-foreground">Votre réponse : <span className="text-foreground">{answerText(q, phase.answers[i] ?? null)}</span></p>
              {!good && <p className="mt-1">Réponse attendue : <strong>{correctLabel(q)}</strong></p>}
              {q.explication && <p className="mt-2 leading-relaxed text-muted-foreground">{q.explication}</p>}
              {q.source && <p className="mt-1 text-xs text-muted-foreground">Source : {q.source}</p>}
            </li>); })}
        </ol>
        <button className={btn} onClick={() => setPhase({ name: "play", qs: make(), i: 0, answers: [], checked: false })}>Nouveau quiz avec ces réglages</button>
        <button className="w-full rounded-lg border py-3 font-semibold" onClick={() => setPhase({ name: "setup" })}>Modifier les réglages</button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {exemple && <ExempleBanner />}
      <section className="rounded-xl border bg-card p-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-bold">Documents</h2>
          <button className="text-sm font-medium text-primary" onClick={() => setSel(sel.length === docs.length ? [] : docs.map((d) => d.id))}>{sel.length === docs.length ? "Tout retirer" : "Tout choisir"}</button>
        </div>
        <div className="mt-3 max-h-72 space-y-1.5 overflow-y-auto">
          {docs.map((d) => (
            <label key={d.id} className="grid cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2 rounded-lg border px-3 py-2 text-sm has-checked:border-primary has-checked:bg-accent">
              <input type="checkbox" checked={sel.includes(d.id)} onChange={() => setSel(toggle(sel, d.id))} className="accent-primary" />
              <span className="min-w-0 truncate font-medium">{d.titre}</span>
              <span className="shrink-0 text-xs text-muted-foreground">{counts.get(d.id)} q.</span>
            </label>
          ))}
        </div>
      </section>
      {sel.filter((d) => themes[d]).map((doc) => { const list = themes[doc] ?? []; const out = off[doc] ?? []; return (
        <section key={doc} className="rounded-xl border bg-card p-4">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
            <h2 className="min-w-0 truncate font-bold">Chapitres – {titre(doc)}</h2>
            <button className="shrink-0 text-sm font-medium text-primary" onClick={() => setOff({ ...off, [doc]: out.length === 0 ? list.map((t) => t.id) : [] })}>{out.length === 0 ? "Tout retirer" : "Tout choisir"}</button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {list.map((t) => <button key={t.id} aria-pressed={!out.includes(t.id)} className={`${chip} text-left`} onClick={() => setOff({ ...off, [doc]: toggle(out, t.id) })}>{t.titre} <span className="text-xs opacity-70">({themeCount(doc, t.id)})</span></button>)}
          </div>
        </section>); })}
      <section className="rounded-xl border bg-card p-4">
        <h2 className="font-bold">Difficulté</h2>
        <div className="mt-2 flex flex-wrap gap-2">{niveaux.map((n) => <button key={n} aria-pressed={nv.includes(n)} className={chip} onClick={() => setNv(toggle(nv, n))}>{niveauLabels[n]}</button>)}</div>
        <h2 className="mt-4 font-bold">Types de questions</h2>
        <div className="mt-2 flex flex-wrap gap-2">{types.map((t) => <button key={t} aria-pressed={tp.includes(t)} className={chip} onClick={() => setTp(toggle(tp, t))}>{typeLabels[t]}</button>)}</div>
        <label className="mt-4 block font-bold">Nombre de questions : {nombre}
          <input type="range" min={5} max={40} step={5} value={nombre} onChange={(e) => setNombre(Number(e.target.value))} className="mt-2 w-full accent-primary" />
        </label>
      </section>
      <p className="text-center text-sm text-muted-foreground">{available} question{available > 1 ? "s" : ""} disponible{available > 1 ? "s" : ""} avec ces réglages</p>
      <button className={btn} disabled={available === 0} onClick={() => setPhase({ name: "play", qs: make(), i: 0, answers: [], checked: false })}>Commencer le quiz</button>
      <button className="flex w-full items-center justify-center gap-2 rounded-lg border py-3 font-semibold disabled:opacity-50" disabled={available === 0} onClick={() => setPhase({ name: "print", qs: make(), corrige: true, pool: questions.filter((q) => matchesOptions(q, filters)) })}><Printer className="h-4 w-4" aria-hidden />Version à imprimer (PDF)</button>
    </div>
  );
}

function answerText(q: Question, answer: Answer): string {
  if (answer === null || answer === "") return "Je ne sais pas";
  if (q.type === "qcm-unique" && typeof answer === "number") return q.choix[answer] ?? "Sans réponse";
  if (q.type === "qcm-multiple" && Array.isArray(answer)) return answer.length ? answer.map((i) => q.choix[i] ?? "").join(" ; ") : "Je ne sais pas";
  if (q.type === "vrai-faux" && typeof answer === "boolean") return answer ? "Vrai" : "Faux";
  return typeof answer === "string" ? answer : "Sans réponse";
}

function Play({ q, index, total, titre, answer, checked, onAnswer, onCheck, onSkip, onNext }: { q: Question; index: number; total: number; titre: (id: string) => string; answer: Answer; checked: boolean; onAnswer: (a: Answer) => void; onCheck: () => void; onSkip: () => void; onNext: () => void }) {
  const good = checked && isCorrect(q, answer);
  const opt = (selected: boolean, right: boolean) => `w-full rounded-lg border px-3 py-3 text-left text-sm font-medium ${checked ? (right ? "border-chart-2 bg-chart-2/15" : selected ? "border-destructive bg-destructive/10" : "") : selected ? "border-primary bg-accent" : ""}`;
  const hasAnswer = answer !== null && !(Array.isArray(answer) && answer.length === 0) && answer !== "";
  return (
    <div className="space-y-4">
      <div className="flex justify-between text-xs font-semibold text-muted-foreground"><span className="truncate">{titre(q.document)}</span><span className="shrink-0 tabular-nums">{index + 1}/{total}</span></div>
      <div className="h-1.5 overflow-hidden rounded bg-muted"><div className="h-full bg-primary" style={{ width: `${((index + 1) / total) * 100}%` }} /></div>
      <div className="rounded-xl border bg-card p-4">
        <p className="text-xs font-semibold uppercase text-primary">{typeLabels[q.type]} · {niveauLabels[q.niveau]}</p>
        <p className="mt-2 text-lg font-bold leading-snug">{q.enonce}</p>
      </div>
      <div className="space-y-2">
        {q.type === "qcm-unique" && q.choix.map((c, i) => <button key={i} disabled={checked} className={opt(answer === i, i === q.reponse)} onClick={() => onAnswer(i)}>{c}</button>)}
        {q.type === "qcm-multiple" && <>
          <p className="text-sm text-muted-foreground">Plusieurs réponses possibles.</p>
          {q.choix.map((c, i) => { const cur = Array.isArray(answer) ? answer : []; return <button key={i} disabled={checked} aria-pressed={cur.includes(i)} className={opt(cur.includes(i), q.reponses.includes(i))} onClick={() => onAnswer(toggle(cur, i))}>{c}</button>; })}
        </>}
        {q.type === "vrai-faux" && <div className="grid grid-cols-2 gap-2">{[true, false].map((v) => <button key={String(v)} disabled={checked} className={opt(answer === v, v === q.reponse)} onClick={() => onAnswer(v)}>{v ? "Vrai" : "Faux"}</button>)}</div>}
        {q.type === "reponse-courte" && <input aria-label="Votre réponse" disabled={checked} value={typeof answer === "string" ? answer : ""} onChange={(e) => onAnswer(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && hasAnswer && !checked) onCheck(); }} className="w-full rounded-lg border bg-background px-3 py-3" placeholder="Votre réponse" autoComplete="off" />}
      </div>
      {checked && (
        <div className={`rounded-xl border p-4 text-sm ${good ? "border-chart-2 bg-chart-2/10" : "border-destructive bg-destructive/10"}`}>
          <p className="font-bold">{good ? "Bonne réponse !" : `Réponse attendue : ${correctLabel(q)}`}</p>
          {q.explication && <p className="mt-1">{q.explication}</p>}
          {q.source && <p className="mt-1 text-xs text-muted-foreground">Source : {q.source}</p>}
        </div>
      )}
      {checked ? <button className={btn} onClick={onNext}>{index + 1 < total ? "Question suivante" : "Voir le résultat"}</button> : <button className={btn} disabled={!hasAnswer} onClick={onCheck}>Valider</button>}
      {!checked && q.type === "reponse-courte" && <Button variant="outline" className="w-full" onClick={onSkip}>Je ne sais pas</Button>}
    </div>
  );
}

const field = "mt-1 w-full rounded-lg border bg-background px-3 py-2 font-normal";

function PrintSheet({ qs, corrige, pool, document, titre, onBack, onToggle, onChange }: { qs: Question[]; corrige: boolean; pool: Question[]; document: string; titre: (id: string) => string; onBack: () => void; onToggle: () => void; onChange: (qs: Question[]) => void }) {
  const docs = [...new Set(qs.map((q) => titre(q.document)))];
  const [editing, setEditing] = useState(false);
  // A question being written: first the question itself, then its answer and justification in the answer key.
  const [draft, setDraft] = useState<{ step: "question" | "corrige"; d: CustomDraft } | null>(null);
  const corrigeRef = useRef<HTMLDivElement>(null);
  const step = draft?.step;
  useEffect(() => { if (step === "corrige") corrigeRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }); }, [step]);
  const canRedraw = pool.some((q) => !qs.some((x) => x.id === q.id));
  const d = draft?.d;
  const set = (patch: Partial<CustomDraft>) => { if (draft) setDraft({ ...draft, d: { ...draft.d, ...patch } }); };
  const error = draft ? customQuestionError(draft.d, draft.step) : null;
  const qcm = d?.type === "qcm-unique" || d?.type === "qcm-multiple";
  const small = "flex items-center gap-1 rounded-md border px-2 py-1 text-xs font-semibold disabled:opacity-50";
  return (
    <div className="space-y-4">
      <div className="space-y-2 print:hidden">
        {editing ? <>
          <p className="text-sm text-muted-foreground">Mode modification : retirez une question, repiochez-en une autre avec les mêmes réglages ou ajoutez la vôtre, puis terminez pour imprimer.</p>
          <button className={btn} disabled={draft !== null} onClick={() => setEditing(false)}>Terminer la modification</button>
          {draft && <p className="text-sm text-muted-foreground">Terminez ou annulez la nouvelle question pour continuer.</p>}
        </> : <>
          <p className="text-sm text-muted-foreground">Touchez « Imprimer », puis choisissez « Enregistrer en PDF » comme imprimante pour obtenir le fichier.</p>
          <div className="grid grid-cols-2 gap-2">
            <button className="rounded-lg border py-3 font-semibold" onClick={onBack}>Retour</button>
            <button className="flex items-center justify-center gap-2 rounded-lg bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-50" disabled={qs.length === 0} onClick={() => window.print()}><Printer className="h-4 w-4" aria-hidden />Imprimer</button>
          </div>
          <button className="flex w-full items-center justify-center gap-2 rounded-lg border py-3 font-semibold" onClick={() => setEditing(true)}><Pencil className="h-4 w-4" aria-hidden />Modifier</button>
          <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={corrige} onChange={onToggle} className="accent-primary" />Ajouter le corrigé en fin de document</label>
        </>}
      </div>
      <article className="quiz-print rounded-xl border bg-card p-5 text-sm print:border-0 print:p-0">
        <h2 className="text-xl font-extrabold">Quiz de révision</h2>
        <p className="mt-1 text-muted-foreground">{docs.join(" · ")}</p>
        <p className="mt-1">Nom : ________________________ Date : ____________</p>
        {qs.length === 0 && <p className="mt-4 text-muted-foreground print:hidden">Aucune question : ajoutez-en une pour pouvoir imprimer.</p>}
        <ol className="mt-4 list-decimal space-y-4 pl-5">
          {qs.map((q, i) => (
            <li key={q.id} className="break-inside-avoid">
              <p className="font-semibold">{q.enonce} <span className="font-normal text-muted-foreground">({typeLabels[q.type]})</span></p>
              {(q.type === "qcm-unique" || q.type === "qcm-multiple") && <ul className="mt-1 space-y-0.5">{q.choix.map((c, j) => <li key={j}>☐ {c}</li>)}</ul>}
              {q.type === "vrai-faux" && <p className="mt-1">☐ Vrai &nbsp;&nbsp; ☐ Faux</p>}
              {q.type === "reponse-courte" && <p className="mt-2">______________________________________________</p>}
              {editing && (
                <div className="mt-2 flex flex-wrap gap-2 print:hidden">
                  <button className={small} disabled={!canRedraw} aria-label={`Repiocher la question ${i + 1}`} onClick={() => { const next = redrawQuestion(pool, qs, i); if (next) onChange(next); }}><RefreshCw className="h-3.5 w-3.5" aria-hidden />Repiocher</button>
                  <button className={`${small} text-destructive`} aria-label={`Retirer la question ${i + 1}`} onClick={() => onChange(qs.filter((_, j) => j !== i))}><Trash2 className="h-3.5 w-3.5" aria-hidden />Retirer</button>
                </div>
              )}
            </li>
          ))}
        </ol>
        {editing && !draft && <button className="mt-4 flex w-full items-center justify-center gap-2 rounded-lg border border-dashed border-primary py-3 font-semibold text-primary print:hidden" onClick={() => setDraft({ step: "question", d: emptyCustomDraft })}><Plus className="h-4 w-4" aria-hidden />Ajouter une question</button>}
        {d && draft.step === "question" && (
          <div className="mt-4 space-y-3 rounded-lg border border-primary p-3 print:hidden">
            <p className="font-bold">Nouvelle question</p>
            <div className="flex flex-wrap gap-2">{types.map((t) => <button key={t} aria-pressed={d.type === t} className={chip} onClick={() => set({ type: t, bonnes: [] })}>{typeLabels[t]}</button>)}</div>
            <label className="block font-medium">Énoncé<textarea rows={2} value={d.enonce} onChange={(e) => set({ enonce: e.target.value })} className={field} /></label>
            {qcm && <>
              {d.choix.map((c, i) => <input key={i} aria-label={`Choix ${i + 1}`} placeholder={`Choix ${i + 1}`} value={c} onChange={(e) => set({ choix: d.choix.map((x, j) => (j === i ? e.target.value : x)), bonnes: [] })} className={field} />)}
              {d.choix.length < 6 && <button className={small} onClick={() => set({ choix: [...d.choix, ""] })}><Plus className="h-3.5 w-3.5" aria-hidden />Ajouter un choix</button>}
            </>}
            {error && <p className="text-muted-foreground">{error}</p>}
            <div className="grid grid-cols-2 gap-2">
              <button className="rounded-lg border py-2.5 font-semibold" onClick={() => setDraft(null)}>Annuler</button>
              <button className="rounded-lg bg-primary py-2.5 font-semibold text-primary-foreground disabled:opacity-50" disabled={error !== null} onClick={() => setDraft({ step: "corrige", d: { ...d, choix: qcm ? d.choix.map((c) => c.trim()).filter((c) => c !== "") : d.choix, bonnes: [] } })}>Passer au corrigé</button>
            </div>
          </div>
        )}
        {(corrige || editing) && (
          <section className={`mt-6 break-before-page ${corrige ? "" : "print:hidden"}`}>
            <h3 className="text-lg font-bold">Corrigé</h3>
            <ol className="mt-2 list-decimal space-y-1 pl-5">{qs.map((q) => <li key={q.id}><strong>{correctLabel(q)}</strong>{q.explication ? ` — ${q.explication}` : ""}</li>)}</ol>
            {d && draft.step === "corrige" && (
              <div ref={corrigeRef} className="mt-4 scroll-mt-20 space-y-3 rounded-lg border border-primary p-3 print:hidden">
                <p className="font-bold">Corrigé de la nouvelle question</p>
                <p>{d.enonce}</p>
                {qcm && <div className="space-y-2">
                  <p className="font-medium">{d.type === "qcm-unique" ? "Touchez la bonne réponse" : "Touchez les bonnes réponses"}</p>
                  {d.choix.map((c, i) => <button key={i} aria-pressed={d.bonnes.includes(i)} className="block w-full rounded-lg border px-3 py-2 text-left font-medium aria-pressed:border-primary aria-pressed:bg-accent" onClick={() => set({ bonnes: d.type === "qcm-unique" ? [i] : toggle(d.bonnes, i) })}>{c}</button>)}
                </div>}
                {d.type === "vrai-faux" && <div className="grid grid-cols-2 gap-2">{[true, false].map((v) => <button key={String(v)} aria-pressed={d.vrai === v} className="rounded-lg border py-2 font-medium aria-pressed:border-primary aria-pressed:bg-accent" onClick={() => set({ vrai: v })}>{v ? "Vrai" : "Faux"}</button>)}</div>}
                {d.type === "reponse-courte" && <label className="block font-medium">Réponse attendue<input value={d.reponseCourte} onChange={(e) => set({ reponseCourte: e.target.value })} className={field} /></label>}
                <label className="block font-medium">Justification<textarea rows={3} value={d.explication} onChange={(e) => set({ explication: e.target.value })} className={field} /></label>
                {error && <p className="text-muted-foreground">{error}</p>}
                <div className="grid grid-cols-2 gap-2">
                  <button className="rounded-lg border py-2.5 font-semibold" onClick={() => setDraft({ ...draft, step: "question" })}>Revenir à la question</button>
                  <button className="rounded-lg bg-primary py-2.5 font-semibold text-primary-foreground disabled:opacity-50" disabled={error !== null} onClick={() => { onChange([...qs, buildCustomQuestion(d, `perso-${Date.now()}`, document)]); setDraft(null); }}>Ajouter au quiz</button>
                </div>
              </div>
            )}
          </section>
        )}
      </article>
    </div>
  );
}
