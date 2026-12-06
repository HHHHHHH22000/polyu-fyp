export type MessageRole = "system" | "user" | "assistant";
export type MessageStatus = "pending" | "completed" | "failed";

export interface ChatSession {
  id: string;
  title: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface ChatMessage {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  modelName: string | null;
  status: MessageStatus;
  latencyMs: number | null;
  createdAt: string;
}

export interface SendMessageResponse {
  session: ChatSession;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  adapter: string;
}

export interface HealthResponse {
  status: string;
  service: string;
  database: {
    engine: string;
    file: string;
    path: string;
    connected: boolean;
  };
  robotReplyService: {
    reachable: boolean;
    url: string;
    adapter: string;
    model: string | null;
    fallbackEnabled: boolean;
  };
  timestamp: string;
}
