import crypto from "node:crypto";
import type { ChatMessage, ChatSession } from "../models/chat.js";
import type { MessageRepository } from "../repositories/messageRepository.js";
import type { SessionRepository } from "../repositories/sessionRepository.js";

export class NotFoundError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "NotFoundError";
  }
}

export class SessionService {
  constructor(
    private readonly sessionRepository: SessionRepository,
    private readonly messageRepository: MessageRepository,
  ) {}

  listSessions(search?: string): ChatSession[] {
    return this.sessionRepository.findAll(search);
  }

  createSession(title?: string): ChatSession {
    const cleanTitle = title?.trim() || "New Chat";
    const id = crypto.randomUUID();
    return this.sessionRepository.create(id, cleanTitle);
  }

  getSessionWithMessages(sessionId: string): {
    session: ChatSession;
    messages: ChatMessage[];
  } {
    const session = this.sessionRepository.findById(sessionId);
    if (!session) {
      throw new NotFoundError(`Session '${sessionId}' was not found.`);
    }
    const messages = this.messageRepository.findBySessionId(sessionId);
    return { session, messages };
  }

  renameSession(sessionId: string, title: string): ChatSession {
    const updated = this.sessionRepository.updateTitle(sessionId, title.trim());
    if (!updated) {
      throw new NotFoundError(`Session '${sessionId}' was not found.`);
    }
    return updated;
  }

  deleteSession(sessionId: string): void {
    const deleted = this.sessionRepository.deleteById(sessionId);
    if (!deleted) {
      throw new NotFoundError(`Session '${sessionId}' was not found.`);
    }
  }
}
