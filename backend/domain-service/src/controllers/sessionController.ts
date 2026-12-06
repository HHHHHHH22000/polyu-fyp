import type { Request, Response } from "express";
import { NotFoundError, SessionService } from "../services/sessionService.js";

export class SessionController {
  constructor(private readonly sessionService: SessionService) {}

  listSessions = (req: Request, res: Response): void => {
    const search =
      typeof req.query.q === "string" ? req.query.q : undefined;
    const sessions = this.sessionService.listSessions(search);
    res.json({ sessions });
  };

  createSession = (req: Request, res: Response): void => {
    const body = req.body as { title?: unknown } | undefined;
    const title = typeof body?.title === "string" ? body.title : undefined;
    const session = this.sessionService.createSession(title);
    res.status(201).json({ session });
  };

  getSession = (req: Request, res: Response): void => {
    const sessionId = String(req.params.sessionId || "").trim();
    if (!sessionId) {
      res.status(400).json({ error: "Session ID is required." });
      return;
    }

    try {
      const payload = this.sessionService.getSessionWithMessages(sessionId);
      res.json(payload);
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      throw error;
    }
  };

  renameSession = (req: Request, res: Response): void => {
    const sessionId = String(req.params.sessionId || "").trim();
    const body = req.body as { title?: unknown } | undefined;
    const title = typeof body?.title === "string" ? body.title.trim() : "";

    if (!sessionId) {
      res.status(400).json({ error: "Session ID is required." });
      return;
    }
    if (!title) {
      res.status(400).json({ error: "Field 'title' must be a non-empty string." });
      return;
    }

    try {
      const session = this.sessionService.renameSession(sessionId, title);
      res.json({ session });
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      throw error;
    }
  };

  deleteSession = (req: Request, res: Response): void => {
    const sessionId = String(req.params.sessionId || "").trim();
    if (!sessionId) {
      res.status(400).json({ error: "Session ID is required." });
      return;
    }

    try {
      this.sessionService.deleteSession(sessionId);
      res.status(204).send();
    } catch (error) {
      if (error instanceof NotFoundError) {
        res.status(404).json({ error: error.message });
        return;
      }
      throw error;
    }
  };
}
