import { useRef } from "react";
import Markdown from "react-markdown";

/** Chapter headings stay in the editable Markdown, not in the application code. */
export function GossuapFiche({ text, pdfUrl }: { text: string; pdfUrl: string | null }) {
  const [intro = "", ...parts] = text.split(/^## /m);
  const chapters = parts.map((part) => {
    const end = part.indexOf("\n");
    return { title: part.slice(0, end), body: part.slice(end + 1), page: part.match(/p\. PDF (\d+)/)?.[1] };
  });
  const contents = useRef<HTMLElement>(null);
  const sections = useRef<(HTMLElement | null)[]>([]);
  function show(element: HTMLElement | null | undefined) {
    element?.scrollIntoView({ block: "start", behavior: "instant" });
    element?.focus({ preventScroll: true });
  }
  return (
    <div className="space-y-5">
      <div className="fiche rounded-2xl border bg-card p-5"><Markdown>{intro}</Markdown></div>
      <nav ref={contents} tabIndex={-1} aria-label="Chapitres du GOSSUAP" className="scroll-mt-20 rounded-2xl border bg-card p-5">
        <h2 className="text-lg font-bold">Retrouver un chapitre</h2>
        <p className="mt-1 text-sm text-muted-foreground">Un doute après un quiz ? Choisissez la section pour relire l’essentiel.</p>
        <div className="mt-4 grid gap-2 sm:grid-cols-2">
          {chapters.map((chapter, i) => (
            <button key={chapter.title} type="button" onClick={() => show(sections.current[i])} className="rounded-lg border px-3 py-3 text-left text-sm font-semibold hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring">
              {chapter.title}
            </button>
          ))}
        </div>
      </nav>
      {chapters.map((chapter, i) => (
        <section key={chapter.title} ref={(el) => { sections.current[i] = el; }} tabIndex={-1} aria-labelledby={`gossuap-chapitre-${i}`} className="fiche scroll-mt-20 rounded-2xl border bg-card p-5">
          <h2 id={`gossuap-chapitre-${i}`} style={{ marginTop: 0 }}>{chapter.title}</h2>
          <Markdown>{chapter.body}</Markdown>
          <div className="mt-4 flex flex-wrap gap-3 border-t pt-3 text-sm font-semibold">
            <button type="button" onClick={() => show(contents.current)} className="rounded-md px-2 py-2 text-primary underline">Retour aux chapitres</button>
            {pdfUrl && chapter.page && <a href={`${pdfUrl}#page=${chapter.page}`} target="_blank" rel="noopener" className="rounded-md px-2 py-2 text-primary underline">Consulter ce chapitre dans le GOSSUAP</a>}
          </div>
        </section>
      ))}
    </div>
  );
}
