import { CheckCircle2, RefreshCw, ServerCrash } from "lucide-react";
import { useCallback, useEffect, useState } from "react";
import { chatApi } from "../api/chatApi";
import type { HealthResponse } from "../types/chat";

export function StatusPage() {
  const [health, setHealth] = useState<HealthResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await chatApi.getHealth();
      setHealth(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to fetch service status.",
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadHealth();
  }, [loadHealth]);

  return (
    <div className="h-full overflow-y-auto px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-[820px] space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-5">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-slate-900">
              System Status
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Connectivity and runtime adapters across domain-service, SQLite,
              and robot-reply-service.
            </p>
          </div>
          <button
            type="button"
            disabled={loading}
            onClick={() => void loadHealth()}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Refresh
          </button>
        </div>

        {error ? (
          <div
            role="alert"
            className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800"
          >
            {error}
          </div>
        ) : loading && !health ? (
          <div className="space-y-3">
            <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
            <div className="h-24 rounded-xl bg-slate-100 animate-pulse" />
          </div>
        ) : health ? (
          <div className="divide-y divide-slate-200 rounded-xl border border-slate-200 bg-white">
            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Domain Service
                </div>
                <div className="mt-1 text-xs text-slate-500 font-mono-tabular">
                  {health.database.engine.toUpperCase()} · {health.database.file}
                </div>
              </div>
              <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                <span>Connected</span>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 p-5">
              <div>
                <div className="text-sm font-semibold text-slate-900">
                  Robot Reply Service Proxy
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-slate-500 font-mono-tabular">
                  <span>{health.robotReplyService.url}</span>
                  <span aria-hidden="true">·</span>
                  <span>adapter: {health.robotReplyService.adapter}</span>
                  {health.robotReplyService.model && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span>model: {health.robotReplyService.model}</span>
                    </>
                  )}
                </div>
              </div>

              {health.robotReplyService.reachable ? (
                <div className="flex items-center gap-2 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                  <span>Flask Upstream Online</span>
                </div>
              ) : (
                <div className="flex items-center gap-2 text-xs font-medium text-amber-700">
                  <ServerCrash className="h-4 w-4" aria-hidden="true" />
                  <span>
                    {health.robotReplyService.fallbackEnabled
                      ? "Flask Offline (Mock Fallback Active)"
                      : "Flask Offline"}
                  </span>
                </div>
              )}
            </div>

            <div className="p-5 text-xs text-slate-500">
              <span>Database path: </span>
              <span className="font-mono-tabular text-slate-700">
                {health.database.path}
              </span>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
