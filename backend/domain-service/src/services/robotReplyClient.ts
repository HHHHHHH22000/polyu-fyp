import type {
  RobotContextMessage,
  RobotReplyResult,
  RobotUpstreamHealth,
} from "../models/chat.js";

export interface IRobotReplyClient {
  checkHealth(): Promise<RobotUpstreamHealth>;
  generateReply(messages: RobotContextMessage[]): Promise<RobotReplyResult>;
}

export class UpstreamReplyError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "UpstreamReplyError";
  }
}

export class HttpRobotReplyClient implements IRobotReplyClient {
  constructor(
    private readonly baseUrl: string,
    private readonly timeoutMs: number,
    private readonly fallbackToMock: boolean,
  ) {}

  async checkHealth(): Promise<RobotUpstreamHealth> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);

    try {
      const response = await fetch(`${this.baseUrl}/health`, {
        signal: controller.signal,
      });
      if (!response.ok) {
        return {
          reachable: false,
          url: this.baseUrl,
          adapter: this.fallbackToMock ? "mock-fallback" : "unavailable",
          model: null,
          fallbackEnabled: this.fallbackToMock,
        };
      }
      const data = (await response.json()) as {
        adapter?: string;
        model?: string;
      };
      return {
        reachable: true,
        url: this.baseUrl,
        adapter: data.adapter || "unknown",
        model: data.model || null,
        fallbackEnabled: this.fallbackToMock,
      };
    } catch {
      return {
        reachable: false,
        url: this.baseUrl,
        adapter: this.fallbackToMock ? "mock-fallback" : "unavailable",
        model: this.fallbackToMock ? "google/gemma-4-E2B-it" : null,
        fallbackEnabled: this.fallbackToMock,
      };
    } finally {
      clearTimeout(timer);
    }
  }

  async generateReply(
    messages: RobotContextMessage[],
  ): Promise<RobotReplyResult> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);

    try {
      const response = await fetch(`${this.baseUrl}/api/v1/reply`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          messages,
          generationConfig: { maxNewTokens: 256 },
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errorBody = await response.text();
        throw new UpstreamReplyError(
          `robot-reply-service returned HTTP ${response.status}: ${errorBody}`,
        );
      }

      const data = (await response.json()) as Partial<RobotReplyResult>;
      if (typeof data.reply !== "string") {
        throw new UpstreamReplyError(
          "robot-reply-service returned malformed response payload.",
        );
      }

      return {
        reply: data.reply,
        model: data.model || "google/gemma-4-E2B-it",
        adapter: data.adapter || "http-proxy",
        latencyMs: Number(data.latencyMs ?? 0),
      };
    } catch (error) {
      if (this.fallbackToMock) {
        return this.runLocalFallback(messages);
      }
      if (error instanceof UpstreamReplyError) {
        throw error;
      }
      throw new UpstreamReplyError(
        `Unable to reach robot-reply-service at ${this.baseUrl}.`,
      );
    } finally {
      clearTimeout(timer);
    }
  }

  private runLocalFallback(messages: RobotContextMessage[]): RobotReplyResult {
    const started = Date.now();
    const lastUser =
      [...messages]
        .reverse()
        .find((m) => m.role === "user")
        ?.content.map((part) => part.text)
        .join(" ")
        .trim() || "";

    const lower = lastUser.toLowerCase();
    let reply: string;

    if (lower.includes("date") || lower.includes("today")) {
      const formatted = new Date().toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
      });
      reply = `Today's date is ${formatted}.`;
    } else if (/\b(hello|hi|hey)\b/.test(lower)) {
      reply = `Hello! Your message and ${messages.length} context turn(s) were saved to robot_db.db. Note that the local Flask service on :8081 is currently offline, so domain-service served this response via its fallback adapter.`;
    } else {
      reply = `Received "${lastUser}" with ${messages.length} context message(s) persisted in SQLite (robot_db.db). Start the Flask server at backend/robot-reply-service on port 8081 to route live inference through your local Gemma adapter.`;
    }

    return {
      reply,
      model: "google/gemma-4-E2B-it",
      adapter: "mock-fallback",
      latencyMs: Math.max(4, Date.now() - started),
    };
  }
}
