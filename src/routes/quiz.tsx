import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { ContentError } from "@/components/app/ContentError";
import { Quiz } from "@/components/quiz/Quiz";
import { libraryQuery } from "@/lib/content";
import { quizBankQuery } from "@/lib/quiz";

const desc = "Quiz sur un ou plusieurs documents opérationnels : niveau, types de questions, version imprimable en PDF.";
export const Route = createFileRoute("/quiz")({
  head: () => ({
    meta: [
      { title: "Quiz – Révisions SP" },
      { name: "description", content: desc },
      { property: "og:title", content: "Quiz – Révisions SP" },
      { property: "og:description", content: desc },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  loader: ({ context }) => Promise.all([context.queryClient.ensureQueryData(libraryQuery), context.queryClient.ensureQueryData(quizBankQuery)]),
  errorComponent: ContentError,
  notFoundComponent: () => <p>Quiz introuvable.</p>,
  component: Page,
});

function Page() {
  const { data: library } = useSuspenseQuery(libraryQuery);
  const { data: bank } = useSuspenseQuery(quizBankQuery);
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold">Quiz</h1>
        <p className="text-sm text-muted-foreground">Choisissez un ou plusieurs documents, le niveau et les types de questions.</p>
      </div>
      <Quiz library={library} questions={bank.questions} exemple={bank.exemple} themes={bank.themes} />
    </div>
  );
}
