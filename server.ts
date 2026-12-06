import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  createDomainApp,
  mountStaticSpa,
} from "./backend/domain-service/src/app.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const HOST = "0.0.0.0";
const WEB_ROOT = path.resolve(__dirname, "frontend/user-web");
const WEB_DIST = path.resolve(WEB_ROOT, "dist");

async function startServer(): Promise<void> {
  const app = createDomainApp();
  const isProd = process.env.NODE_ENV === "production";

  if (!isProd) {
    const { createServer: createViteServer } = await import(
      "./frontend/user-web/node_modules/vite/dist/node/index.js"
    );

    const vite = await createViteServer({
      root: WEB_ROOT,
      server: {
        middlewareMode: true,
        host: HOST,
        allowedHosts: true,
      },
      appType: "spa",
    });

    app.use(vite.middlewares);
  } else {
    mountStaticSpa(app, WEB_DIST);
  }

  app.listen(PORT, HOST, () => {
    console.log(
      `PolyU Robot Workspace (user-web + domain-service) listening on http://${HOST}:${PORT}`,
    );
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
