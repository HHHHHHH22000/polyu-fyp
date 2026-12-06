import type { DatabaseSync } from "node:sqlite";
import type { ChatSession } from "../models/chat.js";

interface SessionRow {
  id: string;
  title: string;
  last_message_preview: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

function mapSession(row: SessionRow): ChatSession {
  return {
    id: row.id,
    title: row.title,
    lastMessagePreview: row.last_message_preview,
    messageCount: Number(row.message_count ?? 0),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SessionRepository {
  constructor(private readonly db: DatabaseSync) {}

  findAll(search?: string): ChatSession[] {
    const trimmed = search?.trim();
    if (trimmed) {
      const pattern = `%${trimmed}%`;
      const stmt = this.db.prepare(`
        SELECT s.id, s.title, s.last_message_preview, s.created_at, s.updated_at,
               COUNT(m.id) AS message_count
        FROM chat_sessions s
        LEFT JOIN chat_messages m ON m.session_id = s.id
        WHERE s.title LIKE ? OR s.last_message_preview LIKE ?
        GROUP BY s.id
        ORDER BY s.updated_at DESC
      `);
      const rows = stmt.all(pattern, pattern) as unknown as SessionRow[];
      return rows.map(mapSession);
    }

    const stmt = this.db.prepare(`
      SELECT s.id, s.title, s.last_message_preview, s.created_at, s.updated_at,
             COUNT(m.id) AS message_count
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON m.session_id = s.id
      GROUP BY s.id
      ORDER BY s.updated_at DESC
    `);
    const rows = stmt.all() as unknown as SessionRow[];
    return rows.map(mapSession);
  }

  findById(sessionId: string): ChatSession | null {
    const stmt = this.db.prepare(`
      SELECT s.id, s.title, s.last_message_preview, s.created_at, s.updated_at,
             COUNT(m.id) AS message_count
      FROM chat_sessions s
      LEFT JOIN chat_messages m ON m.session_id = s.id
      WHERE s.id = ?
      GROUP BY s.id
    `);
    const row = stmt.get(sessionId) as unknown as SessionRow | undefined;
    return row ? mapSession(row) : null;
  }

  create(id: string, title: string): ChatSession {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      INSERT INTO chat_sessions (id, title, last_message_preview, created_at, updated_at)
      VALUES (?, ?, '', ?, ?)
    `);
    stmt.run(id, title, now, now);
    return {
      id,
      title,
      lastMessagePreview: "",
      messageCount: 0,
      createdAt: now,
      updatedAt: now,
    };
  }

  updateTitle(sessionId: string, title: string): ChatSession | null {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE chat_sessions
      SET title = ?, updated_at = ?
      WHERE id = ?
    `);
    const result = stmt.run(title, now, sessionId);
    if (result.changes === 0) {
      return null;
    }
    return this.findById(sessionId);
  }

  touch(sessionId: string, lastMessagePreview: string): void {
    const now = new Date().toISOString();
    const stmt = this.db.prepare(`
      UPDATE chat_sessions
      SET last_message_preview = ?, updated_at = ?
      WHERE id = ?
    `);
    stmt.run(lastMessagePreview, now, sessionId);
  }

  deleteById(sessionId: string): boolean {
    const stmt = this.db.prepare(`DELETE FROM chat_sessions WHERE id = ?`);
    const result = stmt.run(sessionId);
    return result.changes > 0;
  }
}
