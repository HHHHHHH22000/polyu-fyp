import {
  Activity,
  Check,
  MessageSquarePlus,
  Pencil,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { useState } from "react";
import { Link, NavLink, useLocation, useParams } from "react-router-dom";
import type { ChatSession } from "../types/chat";

interface SessionSidebarProps {
  sessions: ChatSession[];
  loading: boolean;
  searchQuery: string;
  onSearchChange: (value: string) => void;
  onNewChat: () => void;
  onRenameSession: (sessionId: string, title: string) => Promise<void>;
  onDeleteSession: (sessionId: string) => Promise<void>;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}

function formatRelativeTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const diffMs = Date.now() - date.getTime();
  const mins = Math.floor(diffMs / 60_000);
  if (mins < 1) return "now";
  if (mins < 60) return `${mins}m`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h`;
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

export function SessionSidebar({
  sessions,
  loading,
  searchQuery,
  onSearchChange,
  onNewChat,
  onRenameSession,
  onDeleteSession,
  mobileOpen,
  onCloseMobile,
}: SessionSidebarProps) {
  const { sessionId: activeSessionId } = useParams();
  const location = useLocation();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState("");
  const [busyId, setBusyId] = useState<string | null>(null);

  const startEditing = (session: ChatSession) => {
    setEditingId(session.id);
    setDraftTitle(session.title);
  };

  const commitRename = async (sessionId: string) => {
    const trimmed = draftTitle.trim();
    setEditingId(null);
    if (!trimmed) return;
    setBusyId(sessionId);
    try {
      await onRenameSession(sessionId, trimmed);
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (sessionId: string) => {
    setBusyId(sessionId);
    try {
      await onDeleteSession(sessionId);
    } finally {
      setBusyId(null);
    }
  };

  const sidebarContent = (
    <aside className="flex h-full w-[268px] flex-col border-r border-slate-200 bg-slate-50/80 text-slate-900">
      <div className="flex h-14 items-center justify-between border-b border-slate-200 px-4">
        <Link
          to="/"
          onClick={onCloseMobile}
          className="font-display text-base font-semibold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          PolyU Robot
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close session drawer"
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-slate-500 hover:bg-slate-200/60 hover:text-slate-900 lg:hidden"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="p-3 space-y-2.5 border-b border-slate-200/80">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex w-full min-h-[42px] items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-blue-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 whitespace-nowrap"
        >
          <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
          New Chat
        </button>

        <div className="relative">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder="Search conversations..."
            aria-label="Search conversations"
            className="w-full min-h-[38px] rounded-lg border border-slate-200 bg-white pl-8 pr-3 text-xs text-slate-800 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
          />
        </div>
      </div>

      <div className="flex-1 overflow-y-auto px-2 py-2">
        {loading && sessions.length === 0 ? (
          <div className="space-y-2 px-2 py-3">
            <div className="h-10 rounded-lg bg-slate-200/60 animate-pulse" />
            <div className="h-10 rounded-lg bg-slate-200/60 animate-pulse" />
            <div className="h-10 rounded-lg bg-slate-200/60 animate-pulse" />
          </div>
        ) : sessions.length === 0 ? (
          <p className="px-3 py-6 text-xs text-slate-500">
            {searchQuery.trim()
              ? "No matching conversations."
              : "No saved conversations yet. Start a new chat above."}
          </p>
        ) : (
          <ul className="space-y-1" aria-label="Chat sessions">
            {sessions.map((session) => {
              const isActive =
                location.pathname.startsWith("/chat/") &&
                activeSessionId === session.id;
              const isEditing = editingId === session.id;

              return (
                <li key={session.id}>
                  <div
                    className={`group flex min-h-[44px] items-center justify-between gap-1 rounded-lg px-2.5 py-2 transition-colors ${
                      isActive
                        ? "bg-white text-slate-900 ring-1 ring-slate-200"
                        : "text-slate-700 hover:bg-slate-200/50"
                    }`}
                  >
                    {isEditing ? (
                      <form
                        className="flex flex-1 items-center gap-1"
                        onSubmit={(e) => {
                          e.preventDefault();
                          void commitRename(session.id);
                        }}
                      >
                        <input
                          type="text"
                          value={draftTitle}
                          onChange={(e) => setDraftTitle(e.target.value)}
                          autoFocus
                          aria-label="Rename conversation"
                          className="w-full rounded border border-blue-600 bg-white px-2 py-1 text-xs text-slate-900 focus:outline-none"
                        />
                        <button
                          type="submit"
                          aria-label="Confirm rename"
                          className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-blue-600 hover:bg-blue-50"
                        >
                          <Check className="h-3.5 w-3.5" />
                        </button>
                      </form>
                    ) : (
                      <>
                        <Link
                          to={`/chat/${session.id}`}
                          onClick={onCloseMobile}
                          className="min-w-0 flex-1"
                        >
                          <div className="truncate text-sm font-medium text-slate-900">
                            {session.title}
                          </div>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500 font-mono-tabular">
                            <span>{session.messageCount} msg</span>
                            <span aria-hidden="true">·</span>
                            <span>{formatRelativeTime(session.updatedAt)}</span>
                          </div>
                        </Link>

                        <div className="flex items-center gap-0.5 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
                          <button
                            type="button"
                            disabled={busyId === session.id}
                            onClick={() => startEditing(session)}
                            aria-label={`Rename ${session.title}`}
                            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-slate-400 hover:bg-slate-200/70 hover:text-slate-800"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            disabled={busyId === session.id}
                            onClick={() => void handleDelete(session.id)}
                            aria-label={`Delete ${session.title}`}
                            className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <div className="border-t border-slate-200 p-3">
        <NavLink
          to="/status"
          onClick={onCloseMobile}
          className={({ isActive }) =>
            `flex min-h-[42px] items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
              isActive
                ? "bg-white text-blue-600 ring-1 ring-slate-200"
                : "text-slate-600 hover:bg-slate-200/50 hover:text-slate-900"
            }`
          }
        >
          <Activity className="h-4 w-4 shrink-0" aria-hidden="true" />
          System Status
        </NavLink>
      </div>
    </aside>
  );

  return (
    <>
      <div className="hidden lg:block h-full shrink-0">{sidebarContent}</div>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <div className="relative z-10 h-full">{sidebarContent}</div>
        </div>
      )}
    </>
  );
}
