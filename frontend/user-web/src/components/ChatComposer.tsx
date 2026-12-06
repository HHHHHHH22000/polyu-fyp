import { ArrowUp } from "lucide-react";
import { useRef, useState } from "react";

interface ChatComposerProps {
  disabled?: boolean;
  placeholder?: string;
  onSubmit: (content: string) => Promise<void> | void;
}

export function ChatComposer({
  disabled = false,
  placeholder = "Ask a question...",
  onSubmit,
}: ChatComposerProps) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  const handleSend = async () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    setValue("");
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
    }
    await onSubmit(trimmed);
  };

  const handleInput = (next: string) => {
    setValue(next);
    const el = textareaRef.current;
    if (el) {
      el.style.height = "auto";
      el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
    }
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void handleSend();
      }}
      className="rounded-2xl border border-slate-200 bg-slate-50/70 p-2.5 transition-colors focus-within:border-blue-600 focus-within:bg-white"
    >
      <textarea
        ref={textareaRef}
        rows={1}
        value={value}
        disabled={disabled}
        onChange={(e) => handleInput(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            void handleSend();
          }
        }}
        placeholder={placeholder}
        aria-label="Chat message input"
        className="w-full resize-none bg-transparent px-2 py-1.5 text-[15px] leading-relaxed text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
      />

      <div className="mt-1.5 flex items-center justify-between gap-3 px-1">
        <span className="text-xs text-slate-400">
          Enter to send · Shift + Enter for new line
        </span>
        <button
          type="submit"
          disabled={disabled || !value.trim()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-700 disabled:cursor-not-allowed disabled:bg-slate-200 disabled:text-slate-400 whitespace-nowrap shrink-0"
        >
          <span>{disabled ? "Waiting..." : "Send"}</span>
          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
