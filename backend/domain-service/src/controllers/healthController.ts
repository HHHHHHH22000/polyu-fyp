import type { Request, Response } from "express";
import type { IRobotReplyClient } from "../services/robotReplyClient.js";

export class HealthController {
  constructor(
    private readonly robotReplyClient: IRobotReplyClient,
    private readonly dbPath: string,
  ) {}

  getHealth = async (_req: Request, res: Response): Promise<void> => {
    const upstream = await this.robotReplyClient.checkHealth();
    res.json({
      status: "ok",
      service: "domain-service",
      database: {
        engine: "sqlite",
        file: "robot_db.db",
        path: this.dbPath,
        connected: true,
      },
      robotReplyService: upstream,
      timestamp: new Date().toISOString(),
    });
  };
}
