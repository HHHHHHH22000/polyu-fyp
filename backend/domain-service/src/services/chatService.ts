import crypto from "node:crypto";
import type {
  ChatMessage,
  ChatSession,
  RobotContextMessage,
} from "../models/chat.js";
import type { MessageRepository } from "../repositories/messageRepository.js";
import type { SessionRepository } from "../repositories/sessionRepository.js";
import type { IRobotReplyClient } from "./robotReplyClient.js";
import { NotFoundError } from "./sessionService.js";

export interface SendMessageResult {
  session: ChatSession;
  userMessage: ChatMessage;
  assistantMessage: ChatMessage;
  adapter: string;
}

function summarizeTitle(prompt: string): string {
  const normalized = prompt.replace(/\s+/g, " ").trim();
  if (normalized.length <= 48) {
    return normalized;
  }
  return `${normalized.slice(0, 45).trimEnd()}...`;
}

function summarizePreview(text: string): string {
  const normalized = text.replace(/\s+/g, " ").trim();
  if (normalized.length <= 96) {
    return normalized;
  }
  return `${normalized.slice(0, 93).trimEnd()}...`;
}

export class ChatService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly messageRepository: MessageRepository,
    private readonly robotReplyClient: IRobotReplyClient,
    private readonly contextLimit: number,
  ) {}

  async sendMessage(
    sessionId: string,
    rawContent: string,
  ): Promise<SendMessageResult> {
    const content = rawContent.trim();
    const existingSession = this.sessionRepository.findById(sessionId);
    if (!existingSession) {
      throw new NotFoundError(`Session '${sessionId}' was not found.`);
    }

    const userTimestamp = new Date().toISOString();
    const userMessage = this.messageRepository.create({
      id: crypto.randomUUID(),
      sessionId,
      role: "user",
      content,
      status: "completed",
      createdAt: userTimestamp,
    });

    if (
      existingSession.title === "New Chat" &&
      existingSession.messageCount === 0
    ) {
      this.sessionRepository.updateTitle(sessionId, summarizeTitle(content));
    }

    const contextRows = this.messageRepository.findRecentContextBySessionId(
      sessionId,
      this.contextLimit,
    );

    const contextPayload: RobotContextMessage[] = contextRows.map((msg) => ({
      role: msg.role,
      content: [{ type: "text", text: msg.content }],
    }));

    const pendingTimestamp = new Date(Date.now() + 1).toISOString();
    const pendingAssistant = this.messageRepository.create({
      id: crypto.randomUUID(),
      sessionId,
      role: "assistant",
      content: "",
      status: "pending",
      createdAt: pendingTimestamp,
    });

    try {
      const result = await this.robotReplyClient.generateReply(contextPayload);
      const completedAssistant =
        this.messageRepository.markCompleted(
          pendingAssistant.id,
          result.reply,
          result.model,
          result.latencyMs,
        ) ?? pendingAssistant;

      this.sessionRepository.touch(sessionId, summarizePreview(result.reply));
      const updatedSession =
        this.sessionRepository.findById(sessionId) ?? existingSession;

      return {
        session: updatedSession,
        userMessage,
        assistantMessage: completedAssistant,
        adapter: result.adapter,
      };
    } catch (error) {
      const failureText =
        error instanceof Error ? error.message : "Failed to generate reply.";
      this.messageRepository.markFailed(pendingAssistant.id, failureText);
      this.sessionRepository.touch(sessionId, summarizePreview(content));
      throw error;
    }
  }
}
