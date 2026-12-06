import type {
  ChatMessage,
  ChatSession,
  HealthResponse,
  SendMessageResponse,
} from "../types/chat";

async function requestJson<T>(input: string, init?: RequestInit): Promise<T> {
  const response = await fetch(input, {
    headers: {
      "Content-Type": "application/json",
      ...(init?.headers ?? {}),
    },
    ...init,
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = (await response.json().catch(() => ({}))) as {
    error?: string;
  };

  if (!response.ok) {
    throw new Error(data.error || `Request failed (${response.status})`);
  }

  return data as T;
}

export const chatApi = {
  getHealth(): Promise<HealthResponse> {
    return requestJson<HealthResponse>("/api/health");
  },

  async listSessions(query?: string): Promise<ChatSession[]> {
    const suffix = query?.trim()
      ? `?q=${encodeURIComponent(query.trim())}`
      : "";
    const data = await requestJson<{ sessions: ChatSession[] }>(
      `/api/sessions${suffix}`,
    );
    return data.sessions;
  },

  async createSession(title?: string): Promise<ChatSession> {
    const data = await requestJson<{ session: ChatSession }>("/api/sessions", {
      method: "POST",
      body: JSON.stringify({ title }),
    });
    return data.session;
  },

  getSession(
    sessionId: string,
  ): Promise<{ session: ChatSession; messages: ChatMessage[] }> {
    return requestJson<{ session: ChatSession; messages: ChatMessage[] }>(
      `/api/sessions/${encodeURIComponent(sessionId)}`,
    );
  },

  async renameSession(sessionId: string, title: string): Promise<ChatSession> {
    const data = await requestJson<{ session: ChatSession }>(
      `/api/sessions/${encodeURIComponent(sessionId)}`,
      {
        method: "PATCH",
        body: JSON.stringify({ title }),
      },
    );
    return data.session;
  },

  deleteSession(sessionId: string): Promise<void> {
    return requestJson<void>(`/api/sessions/${encodeURIComponent(sessionId)}`, {
      method: "DELETE",
    });
  },

  sendMessage(sessionId: string, content: string): Promise<SendMessageResponse> {
    return requestJson<SendMessageResponse>(
      `/api/sessions/${encodeURIComponent(sessionId)}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      },
    );
  },
};
