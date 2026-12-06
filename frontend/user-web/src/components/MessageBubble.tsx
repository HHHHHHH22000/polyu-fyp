import { AlertCircle, Check, Copy, RotateCcw } from "lucide-react";
import { useState } from "react";
import type { ChatMessage } from "../types/chat";

interface MessageBubbleProps {
  message: ChatMessage;
  onRetry?: () => void;
}

function formatClockTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

export function MessageBubble({ message, onRetry }: MessageBubbleProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === "user";

  const handleCopy = async () => {
    if (!message.content) return;
    await navigator.clipboard.writeText(message.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  if (isUser) {
    return (
      <div className="flex justify-end">
        <div className="max-w-[82%] rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-[15px] leading-relaxed text-slate-900">
          <div className="whitespace-pre-wrap break-words">{message.content}</div>
          <div className="mt-1.5 flex items-center justify-end gap-1.5 text-[11px] text-slate-500 font-mono-tabular">
            <span>You</span>
            <span aria-hidden="true">·</span>
            <span>{formatClockTime(message.createdAt)}</span>
          </div>
        </div>
      </div>
    );
  }

  return (
    <article className="group py-2">
      <div className="flex items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
          <span className="font-medium text-slate-800">Robot Assistant</span>
          <span aria-hidden="true">·</span>
          <span className="font-mono-tabular">
            {formatClockTime(message.createdAt)}
          </span>
          {message.modelName && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{message.modelName}</span>
            </>
          )}
          {message.latencyMs !== null && (
            <>
              <span aria-hidden="true">·</span>
              <span className="font-mono-tabular">{message.latencyMs}ms</span>
            </>
          )}
        </div>

        {message.status === "completed" && message.content && (
          <button
            type="button"
            onClick={() => void handleCopy()}
            aria-label="Copy response"
            className="inline-flex min-h-[32px] items-center gap-1 rounded-md px-2 text-xs text-slate-400 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 hover:bg-slate-100 hover:text-slate-700 transition-opacity whitespace-nowrap shrink-0"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-600" />
                <span>Copied</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                <span>Copy</span>
              </>
            )}
          </button>
        )}
      </div>

      {message.status === "pending" ? (
        <div className="mt-2.5 space-y-2 max-w-[68ch]">
          <div className="h-4 w-3/4 rounded bg-slate-100 animate-pulse" />
          <div className="h-4 w-1/2 rounded bg-slate-100 animate-pulse" />
        </div>
      ) : message.status === "failed" ? (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/60 px-4 py-3 text-sm text-red-800">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
            <span>{message.content || "Reply request failed."}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Retry
            </button>
          )}
        </div>
      ) : (
        <div className="mt-2 max-w-[68ch] whitespace-pre-wrap break-words text-[15px] leading-[1.65] text-slate-800">
          {message.content}
        </div>
      )}
    </article>
  );
}
