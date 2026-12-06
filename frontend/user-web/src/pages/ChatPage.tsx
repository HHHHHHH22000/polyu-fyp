import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import { chatApi } from "../api/chatApi";
import { ChatComposer } from "../components/ChatComposer";
import { MessageBubble } from "../components/MessageBubble";
import type { ChatMessage, ChatSession } from "../types/chat";

interface ChatPageProps {
  onSessionUpdated: (session: ChatSession) => void;
  onActiveTitleChange: (title: string) => void;
}

interface LocationState {
  initialPrompt?: string;
}

export function ChatPage({
  onSessionUpdated,
  onActiveTitleChange,
}: ChatPageProps) {
  const { sessionId } = useParams<{ sessionId: string }>();
  const location = useLocation();
  const navigate = useNavigate();

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);

  const bottomRef = useRef<HTMLDivElement | null>(null);
  const dispatchedInitialRef = useRef<Set<string>>(new Set());

  const scrollToBottom = useCallback(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, []);

  useEffect(() => {
    scrollToBottom();
  }, [messages, scrollToBottom]);

  const sendPrompt = useCallback(
    async (targetSessionId: string, content: string) => {
      const optimisticUserId = `temp-user-${Date.now()}`;
      const optimisticAssistantId = `temp-assistant-${Date.now()}`;
      const now = new Date().toISOString();

      setError(null);
      setLastFailedPrompt(null);
      setSending(true);

      setMessages((prev) => [
        ...prev,
        {
          id: optimisticUserId,
          sessionId: targetSessionId,
          role: "user",
          content,
          modelName: null,
          status: "completed",
          latencyMs: null,
          createdAt: now,
        },
        {
          id: optimisticAssistantId,
          sessionId: targetSessionId,
          role: "assistant",
          content: "",
          modelName: null,
          status: "pending",
          latencyMs: null,
          createdAt: now,
        },
      ]);

      try {
        const result = await chatApi.sendMessage(targetSessionId, content);
        setMessages((prev) =>
          prev.map((m) => {
            if (m.id === optimisticUserId) return result.userMessage;
            if (m.id === optimisticAssistantId) return result.assistantMessage;
            return m;
          }),
        );
        onSessionUpdated(result.session);
        onActiveTitleChange(result.session.title);
      } catch (err) {
        const msg =
          err instanceof Error ? err.message : "Failed to receive reply.";
        setLastFailedPrompt(content);
        setMessages((prev) =>
          prev.map((m) =>
            m.id === optimisticAssistantId
              ? { ...m, status: "failed", content: msg }
              : m,
          ),
        );
      } finally {
        setSending(false);
      }
    },
    [onActiveTitleChange, onSessionUpdated],
  );

  useEffect(() => {
    if (!sessionId) return;

    let cancelled = false;
    const state = (location.state as LocationState | null) ?? null;
    const initialPrompt = state?.initialPrompt?.trim();

    const loadSession = async () => {
      setLoading(true);
      setError(null);
      try {
        const data = await chatApi.getSession(sessionId);
        if (cancelled) return;
        setMessages(data.messages);
        onActiveTitleChange(data.session.title);

        if (
          initialPrompt &&
          !dispatchedInitialRef.current.has(`${sessionId}:${initialPrompt}`)
        ) {
          dispatchedInitialRef.current.add(`${sessionId}:${initialPrompt}`);
          navigate(location.pathname, { replace: true, state: null });
          await sendPrompt(sessionId, initialPrompt);
        }
      } catch (err) {
        if (cancelled) return;
        setError(
          err instanceof Error ? err.message : "Unable to load conversation.",
        );
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    };

    void loadSession();
    return () => {
      cancelled = true;
    };
  }, [
    location.pathname,
    location.state,
    navigate,
    onActiveTitleChange,
    sendPrompt,
    sessionId,
  ]);

  if (!sessionId) {
    return null;
  }

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex-1 overflow-y-auto px-4 py-6 sm:px-8">
        <div className="mx-auto max-w-[760px] space-y-5">
          {loading ? (
            <div className="space-y-4 py-6">
              <div className="ml-auto h-14 w-2/3 rounded-2xl bg-slate-100 animate-pulse" />
              <div className="h-20 w-4/5 rounded-xl bg-slate-100 animate-pulse" />
            </div>
          ) : error ? (
            <div
              role="alert"
              className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
            >
              {error}
            </div>
          ) : messages.length === 0 ? (
            <div className="py-16 text-center">
              <p className="text-sm text-slate-500">
                This conversation has no messages yet. Ask a question below to
                begin.
              </p>
            </div>
          ) : (
            messages.map((message) => (
              <MessageBubble
                key={message.id}
                message={message}
                onRetry={
                  message.status === "failed" && lastFailedPrompt
                    ? () => void sendPrompt(sessionId, lastFailedPrompt)
                    : undefined
                }
              />
            ))
          )}
          <div ref={bottomRef} />
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-[760px]">
          <ChatComposer
            disabled={sending || loading}
            onSubmit={(content) => sendPrompt(sessionId, content)}
          />
        </div>
      </div>
    </div>
  );
}
