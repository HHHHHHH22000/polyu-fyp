import { Menu } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
  useNavigate,
} from "react-router-dom";
import { chatApi } from "./api/chatApi";
import { OfflineIndicator } from "./components/OfflineIndicator";
import { PWAInstallButton } from "./components/PWAInstallButton";
import { SessionSidebar } from "./components/SessionSidebar";
import { ChatPage } from "./pages/ChatPage";
import { StatusPage } from "./pages/StatusPage";
import { WelcomePage } from "./pages/WelcomePage";
import type { ChatSession } from "./types/chat";

function WorkspaceShell() {
  const navigate = useNavigate();
  const location = useLocation();

  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [sessionsLoading, setSessionsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileDrawerOpen, setMobileDrawerOpen] = useState(false);
  const [activeTitle, setActiveTitle] = useState("New Conversation");

  const loadSessions = useCallback(async (query?: string) => {
    setSessionsLoading(true);
    try {
      const list = await chatApi.listSessions(query);
      setSessions(list);
    } catch {
      // Keep existing sessions when offline or temporarily unreachable
    } finally {
      setSessionsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      void loadSessions(searchQuery);
    }, 150);
    return () => clearTimeout(timer);
  }, [loadSessions, searchQuery]);

  useEffect(() => {
    if (location.pathname === "/") {
      setActiveTitle("New Conversation");
    } else if (location.pathname === "/status") {
      setActiveTitle("System Status");
    }
  }, [location.pathname]);

  const handleStartConversation = async (prompt: string) => {
    const session = await chatApi.createSession("New Chat");
    setSessions((prev) => [session, ...prev]);
    navigate(`/chat/${session.id}`, {
      state: { initialPrompt: prompt },
    });
  };

  const handleSessionUpdated = useCallback((updated: ChatSession) => {
    setSessions((prev) => {
      const without = prev.filter((s) => s.id !== updated.id);
      return [updated, ...without];
    });
  }, []);

  const handleRenameSession = async (sessionId: string, title: string) => {
    const updated = await chatApi.renameSession(sessionId, title);
    handleSessionUpdated(updated);
    if (location.pathname === `/chat/${sessionId}`) {
      setActiveTitle(updated.title);
    }
  };

  const handleDeleteSession = async (sessionId: string) => {
    await chatApi.deleteSession(sessionId);
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    if (location.pathname === `/chat/${sessionId}`) {
      navigate("/");
    }
  };

  return (
    <div className="flex h-screen w-full overflow-hidden bg-white text-slate-900">
      <SessionSidebar
        sessions={sessions}
        loading={sessionsLoading}
        searchQuery={searchQuery}
        onSearchChange={setSearchQuery}
        onNewChat={() => navigate("/")}
        onRenameSession={handleRenameSession}
        onDeleteSession={handleDeleteSession}
        mobileOpen={mobileDrawerOpen}
        onCloseMobile={() => setMobileDrawerOpen(false)}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileDrawerOpen(true)}
              aria-label="Open conversations menu"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 lg:hidden"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="truncate text-sm font-medium text-slate-800">
              {activeTitle}
            </span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <PWAInstallButton />
          </div>
        </header>

        <main className="min-h-0 flex-1 overflow-hidden">
          <Routes>
            <Route
              path="/"
              element={
                <WelcomePage onStartConversation={handleStartConversation} />
              }
            />
            <Route
              path="/chat/:sessionId"
              element={
                <ChatPage
                  onSessionUpdated={handleSessionUpdated}
                  onActiveTitleChange={setActiveTitle}
                />
              }
            />
            <Route path="/status" element={<StatusPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>

      <OfflineIndicator />
    </div>
  );
}

export function App() {
  return (
    <BrowserRouter>
      <WorkspaceShell />
    </BrowserRouter>
  );
}

export default App;
