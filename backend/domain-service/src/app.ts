import fs from "node:fs";
import path from "node:path";
import cors from "cors";
import express from "express";
import { createApiRouter } from "./routes/apiRouter.js";

export function createDomainApp(): express.Express {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: "1mb" }));

  app.use("/api", createApiRouter());

  return app;
}

export function mountStaticSpa(app: express.Express, webDist: string): void {
  app.use(express.static(webDist));
  app.get("*", (_req, res) => {
    const indexFile = path.join(webDist, "index.html");
    if (fs.existsSync(indexFile)) {
      res.sendFile(indexFile);
      return;
    }
    res.status(404).send("user-web build not found. Run npm run build first.");
  });
}
