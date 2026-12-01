import type { AssistantChat } from "../../services/assistantChatService";

type AssistantHistoryProps = {
  chats: readonly AssistantChat[];
  chatsLoading: boolean;
  onOpenChat: (chatId: string) => Promise<void>;
  onDeleteChat: (chatId: string) => Promise<void>;
};

export default function AssistantHistory({
  chats,
  chatsLoading,
  onOpenChat,
  onDeleteChat,
}: AssistantHistoryProps) {
  return (
      <div className="space-y-3">
        {chatsLoading ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center text-sm text-[var(--muted)] shadow-sm">
            Loading chats...
          </div>
        ) : chats.length === 0 ? (
          <div className="rounded-2xl border border-[var(--border-soft)] bg-white p-8 text-center shadow-sm">
            <h2 className="font-bold text-[var(--charcoal)]">
              No chat history yet
            </h2>

            <p className="mt-2 text-sm text-[var(--muted)]">
              Your conversations with Mila will appear here.
            </p>
          </div>
        ) : (
          chats.map((chat) => (
            <div
              key={chat.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-soft)] bg-white p-4 shadow-sm"
            >
              <button
                type="button"
                onClick={() => onOpenChat(chat.id)}
                className="min-w-0 flex-1 text-left"
              >
                <p className="truncate font-semibold text-[var(--charcoal)]">
                  {chat.title}
                </p>

                {chat.updatedAt && (
                  <p className="mt-1 text-xs text-[var(--muted)]">
                    {chat.updatedAt
                      .toDate()
                      .toLocaleDateString("en-US", {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      })}
                  </p>
                )}
              </button>

              <button
                type="button"
                onClick={() => onDeleteChat(chat.id)}
                className="shrink-0 text-xs font-semibold text-red-700 hover:underline"
              >
                Delete
              </button>
            </div>
          ))
        )}
      </div>
  );
}
