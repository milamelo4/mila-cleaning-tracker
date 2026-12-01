import ReactMarkdown from "react-markdown";
import type { Message } from "../../types/assistantMessage";

type AssistantConversationProps = {
  messages: readonly Message[];
  loading: boolean;
  onSaveAnswer: (messageId: string, question: string, answer: string) => Promise<void>;
};

/** The chat transcript and optional save-answer action. */
export default function AssistantConversation({
  messages,
  loading,
  onSaveAnswer,
}: AssistantConversationProps) {
  return (
            <div className="min-h-[220px] rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm sm:p-6">
                {messages.length === 0 ? (
                    <div className="flex min-h-[180px] items-center justify-center text-center">
                        <div className="max-w-md">
                            <h2 className="text-xl font-bold text-[var(--charcoal)]">
                            What would you like to know?
                            </h2>

                            <p className="mt-2 text-sm text-[var(--muted)]">
                            Try asking about your schedule, clients,
                            payments, or business trends.
                            </p>
                        </div>
                    </div>
                ) : (
                <div className="space-y-5">
                {messages.map((message) => (
                    <div
                    key={message.id}
                    className={
                        message.role === "user"
                        ? "flex justify-end"
                        : "flex justify-start"
                    }
                    >
                    <div
                        className={
                        message.role === "user"
                            ? "max-w-[85%] rounded-2xl rounded-br-md bg-[var(--blue-dark)] px-4 py-3 text-sm text-white"
                            : "max-w-[90%] rounded-2xl rounded-bl-md bg-[var(--cream)] px-4 py-3 text-sm text-[var(--charcoal)]"
                        }
                    >
                        {message.role === "assistant" ? (
                        <div>
                            <div className="space-y-2 leading-6 [&_ol]:ml-5 [&_ol]:list-decimal [&_p]:mb-2 [&_p:last-child]:mb-0 [&_strong]:font-bold [&_ul]:ml-5 [&_ul]:list-disc">
                            <ReactMarkdown>
                                {message.content}
                            </ReactMarkdown>
                            </div>

                                {message.question && (
                                <div className="mt-3 border-t border-black/10 pt-2">
                                    <button
                                    type="button"
                                    disabled={message.saved}
                                    onClick={() =>
                                        onSaveAnswer(
                                        message.id,
                                    message.question!,
                                    message.content
                                    )
                                    }
                                    className="text-xs font-semibold text-[var(--blue-dark)] disabled:opacity-60"
                                    >
                                    {message.saved
                                        ? "✓ Saved"
                                        : "☆ Save answer"}
                                    </button>
                                </div>
                                )}
                    </div>
                ) : (
                <p className="whitespace-pre-wrap">
                    {message.content}
                </p>
                )}
            </div>
        </div>
        ))}

        {loading && (
        <div className="flex justify-start">
            <div className="rounded-2xl rounded-bl-md bg-[var(--cream)] px-4 py-3 text-sm text-[var(--muted)]">
                Mila is thinking...
            </div>
        </div>
        )}
        </div>
        )}
        </div>
  );
}
