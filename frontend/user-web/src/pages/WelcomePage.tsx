import { useState } from "react";
import { ChatComposer } from "../components/ChatComposer";

interface WelcomePageProps {
  onStartConversation: (prompt: string) => Promise<void>;
}

const STARTER_PROMPTS = [
  {
    title: "Check today's date",
    prompt: "Hello! What is the date today?",
  },
  {
    title: "Test multi-turn memory",
    prompt: "Remember that our FYP project uses SQLite and Gemma on Flask.",
  },
  {
    title: "Summarize system flow",
    prompt:
      "Explain how user-web, domain-service, and robot-reply-service interact.",
  },
  {
    title: "Draft a robot greeting",
    prompt: "Write a concise greeting for a PolyU campus assistant robot.",
  },
];

export function WelcomePage({ onStartConversation }: WelcomePageProps) {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (prompt: string) => {
    setError(null);
    setSubmitting(true);
    try {
      await onStartConversation(prompt);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to start conversation.",
      );
      setSubmitting(false);
    }
  };

  return (
    <div className="flex h-full flex-col justify-between">
      <div className="flex-1 overflow-y-auto px-4 py-10 sm:px-8">
        <div className="mx-auto max-w-[720px] pt-6 sm:pt-12">
          <h1
            className="font-display text-2xl font-semibold tracking-tight text-slate-900 sm:text-3xl"
            style={{ textWrap: "balance" }}
          >
            Ask the Robot Assistant
          </h1>
          <p className="mt-2.5 max-w-[60ch] text-[15px] leading-relaxed text-slate-600">
            Start a conversation below. Every message is stored in SQLite by
            domain-service and forwarded with session context to
            robot-reply-service.
          </p>

          <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2">
            {STARTER_PROMPTS.map((item) => (
              <button
                key={item.title}
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit(item.prompt)}
                className="flex min-h-[76px] flex-col items-start justify-between rounded-xl border border-slate-200 bg-white p-4 text-left transition-colors hover:border-blue-600/50 hover:bg-slate-50/70 disabled:opacity-60"
              >
                <span className="text-sm font-medium text-slate-900">
                  {item.title}
                </span>
                <span className="mt-1 line-clamp-1 text-xs text-slate-500">
                  {item.prompt}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <div
              role="alert"
              className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
            >
              {error}
            </div>
          )}
        </div>
      </div>

      <div className="border-t border-slate-200/80 bg-white px-4 py-4 sm:px-8">
        <div className="mx-auto max-w-[760px]">
          <ChatComposer
            disabled={submitting}
            placeholder="Start a new conversation..."
            onSubmit={handleSubmit}
          />
        </div>
      </div>
    </div>
  );
}
