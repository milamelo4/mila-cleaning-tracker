import ReactMarkdown from "react-markdown";
import type { SavedAssistantAnswer } from "../../services/savedAssistantService";

type SavedAssistantAnswersProps = {
  savedAnswers: readonly SavedAssistantAnswer[];
  savedLoading: boolean;
  onDeleteSavedAnswer: (answerId: string) => Promise<void>;
};

export default function SavedAssistantAnswers({
  savedAnswers,
  savedLoading,
  onDeleteSavedAnswer,
}: SavedAssistantAnswersProps) {
  return (
        <div className="space-y-4">
            {savedLoading ? (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center text-sm text-[var(--muted)] shadow-sm">
                Loading saved answers...
            </div>
            ) : savedAnswers.length === 0 ? (
            <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center shadow-sm">
                <h2 className="font-bold text-[var(--charcoal)]">
                No saved answers yet
                </h2>

                <p className="mt-2 text-sm text-[var(--muted)]">
                Save useful Mila responses and they will
                appear here.
                </p>
            </div>
            ) : (
            savedAnswers.map((savedAnswer) => (
                <article
                key={savedAnswer.id}
                className="rounded-2xl border border-[var(--border-soft)] bg-white p-5 shadow-sm"
                >
                    <p className="text-xs font-semibold uppercase tracking-wide text-[var(--blue-dark)]">
                        Question
                    </p>

                    <h2 className="mt-1 font-bold text-[var(--charcoal)]">
                        {savedAnswer.question}
                    </h2>

                    <div className="mt-4 border-t border-[var(--border-soft)] pt-4">
                        <div className="space-y-2 text-sm leading-6 text-[var(--charcoal)] [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:font-bold [&_ul]:ml-5 [&_ul]:list-disc">
                        <ReactMarkdown>
                            {savedAnswer.answer}
                        </ReactMarkdown>
                        </div>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-3">
                        {savedAnswer.savedAt ? (
                            <p className="text-xs text-[var(--muted)]">
                            Saved{" "}
                            {savedAnswer.savedAt
                                .toDate()
                                .toLocaleDateString("en-US", {
                                month: "short",
                                day: "numeric",
                                year: "numeric",
                                })}
                            </p>
                        ) : (
                            <span />
                        )}

                        <button
                            type="button"
                            onClick={() =>
                            onDeleteSavedAnswer(savedAnswer.id)
                            }
                            className="text-xs font-semibold text-red-700 hover:underline"
                        >
                            Delete
                        </button>
                    </div>
                </article>
            ))
            )}
        </div>
  );
}
