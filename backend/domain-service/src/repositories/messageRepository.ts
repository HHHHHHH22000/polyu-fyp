import type { DatabaseSync } from "node:sqlite";
import type { ChatMessage, MessageRole, MessageStatus } from "../models/chat.js";

interface MessageRow {
  id: string;
  session_id: string;
  role: MessageRole;
  content: string;
  model_name: string | null;
  status: MessageStatus;
  latency_ms: number | null;
  created_at: string;
}

function mapMessage(row: MessageRow): ChatMessage {
  return {
    id: row.id,
    sessionId: row.session_id,
    role: row.role,
    content: row.content,
    modelName: row.model_name,
    status: row.status,
    latencyMs: row.latency_ms !== null ? Number(row.latency_ms) : null,
    createdAt: row.created_at,
  };
}

export interface CreateMessageInput {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  modelName?: string | null;
  status: MessageStatus;
  latencyMs?: number | null;
  createdAt?: string;
}

export class MessageRepository {
  constructor(private readonly db: DatabaseSync) {}

  findBySessionId(sessionId: string): ChatMessage[] {
    const stmt = this.db.prepare(`
      SELECT id, session_id, role, content, model_name, status, latency_ms, created_at
      FROM chat_messages
      WHERE session_id = ?
      ORDER BY created_at ASC, rowid ASC
    `);
    const rows = stmt.all(sessionId) as unknown as MessageRow[];
    return rows.map(mapMessage);
  }

  findRecentContextBySessionId(sessionId: string, limit: number): ChatMessage[] {
    const stmt = this.db.prepare(`
      SELECT id, session_id, role, content, model_name, status, latency_ms, created_at
      FROM (
        SELECT id, session_id, role, content, model_name, status, latency_ms, created_at, rowid
        FROM chat_messages
        WHERE session_id = ? AND status = 'completed'
        ORDER BY created_at DESC, rowid DESC
        LIMIT ?
      )
      ORDER BY created_at ASC, rowid ASC
    `);
    const rows = stmt.all(sessionId, limit) as unknown as MessageRow[];
    return rows.map(mapMessage);
  }

  create(input: CreateMessageInput): ChatMessage {
    const createdAt = input.createdAt ?? new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO chat_messages (
        id, session_id, role, content, model_name, status, latency_ms, created_at
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    stmt.run(
      input.id,
      input.sessionId,
      input.role,
      input.content,
      input.modelName ?? null,
      input.status,
      input.latencyMs ?? null,
      createdAt,
    );
    return {
      id: input.id,
      sessionId: input.sessionId,
      role: input.role,
      content: input.content,
      modelName: input.modelName ?? null,
      status: input.status,
      latencyMs: input.latencyMs ?? null,
      createdAt,
    };
  }

  markCompleted(
    messageId: string,
    content: string,
    modelName: string,
    latencyMs: number,
  ): ChatMessage | null {
    const stmt = this.db.prepare(`
      UPDATE chat_messages
      SET content = ?, model_name = ?, status = 'completed', latency_ms = ?
      WHERE id = ?
    `);
    const result = stmt.run(content, modelName, latencyMs, messageId);
    if (result.changes === 0) {
      return null;
    }
    const select = this.db.prepare(`
      SELECT id, session_id, role, content, model_name, status, latency_ms, created_at
      FROM chat_messages WHERE id = ?
    `);
    const row = select.get(messageId) as unknown as MessageRow | undefined;
    return row ? mapMessage(row) : null;
  }

  markFailed(messageId: string, errorMessage: string): ChatMessage | null {
    const stmt = this.db.prepare(`
      UPDATE chat_messages
      SET content = ?, status = 'failed'
      WHERE id = ?
    `);
    const result = stmt.run(errorMessage, messageId);
    if (result.changes === 0) {
      return null;
    }
    const select = this.db.prepare(`
      SELECT id, session_id, role, content, model_name, status, latency_ms, created_at
      FROM chat_messages WHERE id = ?
    `);
    const row = select.get(messageId) as unknown as MessageRow | undefined;
    return row ? mapMessage(row) : null;
  }
}
