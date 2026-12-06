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

export interface RobotContextMessage {
  role: MessageRole;
  content: Array<{ type: "text"; text: string }>;
}

export interface RobotReplyResult {
  reply: string;
  model: string;
  adapter: string;
  latencyMs: number;
}

export interface RobotUpstreamHealth {
  reachable: boolean;
  url: string;
  adapter: string;
  model: string | null;
  fallbackEnabled: boolean;
}
