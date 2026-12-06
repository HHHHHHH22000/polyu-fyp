import path from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const SERVICE_ROOT = path.resolve(__dirname, "../..");
const REPO_ROOT = path.resolve(SERVICE_ROOT, "../..");

dotenv.config({ path: path.join(SERVICE_ROOT, ".env") });
dotenv.config({ path: path.join(REPO_ROOT, ".env") });

const rawDbPath =
  process.env.DOMAIN_SERVICE_DB_PATH?.trim() || "./data/robot_db.db";

// Resolve relative to service root when running standalone, or repo root when started from root
export const DOMAIN_SERVICE_DB_PATH = path.isAbsolute(rawDbPath)
  ? rawDbPath
  : path.resolve(
      rawDbPath.startsWith("./backend/domain-service") ? REPO_ROOT : SERVICE_ROOT,
      rawDbPath,
    );

export const DOMAIN_SERVICE_PORT =
  Number(process.env.DOMAIN_SERVICE_PORT) || 3000;

export const ROBOT_REPLY_SERVICE_URL = (
  process.env.ROBOT_REPLY_SERVICE_URL || "http://127.0.0.1:8081"
).replace(/\/+$/, "");

export const ROBOT_REPLY_SERVICE_TIMEOUT_MS =
  Number(process.env.ROBOT_REPLY_SERVICE_TIMEOUT_MS) || 60_000;

export const ROBOT_REPLY_SERVICE_CONTEXT_LIMIT =
  Number(process.env.ROBOT_REPLY_SERVICE_CONTEXT_LIMIT) || 20;

export const ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK =
  process.env.ROBOT_REPLY_SERVICE_FALLBACK_TO_MOCK !== "false";
