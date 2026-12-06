import { Router } from "express";
import { ChatController } from "../controllers/chatController.js";
import { HealthController } from "../controllers/healthController.js";
import { SessionController } from "../controllers/sessionController.js";
import {
  DOMAIN_SERVICE_DB_PATH,
  ROBOT_REPLY_SERVICE_CONTEXT_LIMIT,
  ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK,
  ROBOT_REPLY_SERVICE_TIMEOUT_MS,
  ROBOT_REPLY_SERVICE_URL,
} from "../config/env.js";
import { getDatabase } from "../repositories/database.js";
import { MessageRepository } from "../repositories/messageRepository.js";
import { SessionRepository } from "../repositories/sessionRepository.js";
import { ChatService } from "../services/chatService.js";
import { HttpRobotReplyClient } from "../services/robotReplyClient.js";
import { SessionService } from "../services/sessionService.js";

export function createApiRouter(): Router {
  const db = getDatabase(DOMAIN_SERVICE_DB_PATH);

  const sessionRepository = new SessionRepository(db);
  const messageRepository = new MessageRepository(db);

  const robotReplyClient = new HttpRobotReplyClient(
    ROBOT_REPLY_SERVICE_URL,
    ROBOT_REPLY_SERVICE_TIMEOUT_MS,
    ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK,
  );

  const sessionService = new SessionService(
    sessionRepository,
    messageRepository,
  );
  const chatService = new ChatService(
    sessionRepository,
    messageRepository,
    robotReplyClient,
    ROBOT_REPLY_SERVICE_CONTEXT_LIMIT,
  );

  const healthController = new HealthController(
    robotReplyClient,
    DOMAIN_SERVICE_DB_PATH,
  );
  const sessionController = new SessionController(sessionService);
  const chatController = new ChatController(chatService);

  const router = Router();

  router.get("/health", healthController.getHealth);
  router.get("/sessions", sessionController.listSessions);
  router.post("/sessions", sessionController.createSession);
  router.get("/sessions/:sessionId", sessionController.getSession);
  router.patch("/sessions/:sessionId", sessionController.renameSession);
  router.delete("/sessions/:sessionId", sessionController.deleteSession);
  router.post("/sessions/:sessionId/messages", chatController.sendMessage);

  return router;
}
