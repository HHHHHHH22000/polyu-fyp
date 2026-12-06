import type { Request, Response } from "express";
import { ChatService } from "../services/chatService.js";
import { UpstreamReplyError } from "../services/robotReplyClient.js";
import { NotFoundError } from "../services/sessionService.js";

export class ChatController {
  constructor(private readonly chatService: ChatService) {}

  sendMessage = async (req: Request, res: Response): Promise<void> => {
    const sessionId = String(req.params.sessionId || "").trim();
    const body = req.body as { content?: unknown } | undefined;
    const content =
      typeof body?.content === "string" ? body.content.trim() : "";

    if (!sessionId) {
      res.status(400).json({ error: "Session ID is required." });
      return;
    }
    if (!content) {
      res.status(400).json({
        error: "Field 'content' must be a non-empty string.",
      });
      return;
    }

    try {
      const result = await this.chatService.sendMessage(sessionId, content);
      res.status(201).json(result);
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      if (error instanceof UpstreamReplyError) {
        res.status(502).json({ error: error.message });
        return;
      }
      const message =
        error instanceof Error ? error.message : "Unexpected server error.";
      res.status(500).json({ error: message });
    }
  };
}
