"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { Send, Gauge } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { callApi, type PlaygroundResult } from "@/lib/api";
import { cn } from "@/lib/utils";

interface Endpoint {
  id: string;
  method: "GET" | "POST" | "DELETE";
  // Path template relative to /v1 (e.g. "/me", "/data", "/data/:id").
  path: string;
  scope: string;
  kind: "none" | "body" | "id";
}

const ENDPOINTS: Endpoint[] = [
  { id: "me", method: "GET", path: "/me", scope: "read:profile", kind: "none" },
  { id: "listData", method: "GET", path: "/data", scope: "read:data", kind: "none" },
  { id: "createData", method: "POST", path: "/data", scope: "write:data", kind: "body" },
  { id: "deleteData", method: "DELETE", path: "/data/{id}", scope: "write:data", kind: "id" },
];

const METHOD_TONE: Record<Endpoint["method"], string> = {
  GET: "text-success",
  POST: "text-primary",
  DELETE: "text-danger",
};

function statusTone(status: number): BadgeTone {
  if (status >= 200 && status < 300) return "success";
  if (status === 401 || status === 403 || status === 429) return "warning";
  return "danger";
}

export default function PlaygroundPage() {
  const t = useTranslations("playground");

  const [token, setToken] = useState("");
  const [selected, setSelected] = useState<Endpoint>(ENDPOINTS[0]);
  const [body, setBody] = useState('{"name":"My resource","value":"hello"}');
  const [resourceId, setResourceId] = useState("");
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState<PlaygroundResult | null>(null);
  const [error, setError] = useState("");

  // Prefill the token handed over from the create-token reveal flow, then clear
  // it so it isn't reused on the next visit.
  useEffect(() => {
    const handed = sessionStorage.getItem("keyring_playground_token");
    if (handed) {
      setToken(handed);
      sessionStorage.removeItem("keyring_playground_token");
    }
  }, []);

  async function send() {
    setError("");
    if (!token.trim()) {
      setError(t("tokenRequired"));
      return;
    }

    let path = selected.path;
    let parsedBody: unknown;

    if (selected.kind === "id") {
      if (!resourceId.trim()) {
        setError(t("idRequired"));
        return;
      }
      path = `/data/${encodeURIComponent(resourceId.trim())}`;
    }
    if (selected.kind === "body") {
      try {
        parsedBody = JSON.parse(body);
      } catch {
        setError(t("invalidJson"));
        return;
      }
    }

    setLoading(true);
    setResult(null);
    try {
      const res = await callApi({
        token: token.trim(),
        method: selected.method,
        path,
        body: selected.kind === "body" ? parsedBody : undefined,
      });
      setResult(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("requestError"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title={t("title")} description={t("subtitle")} />

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* Request builder */}
        <Card className="space-y-5 p-5">
          <label className="block space-y-1.5">
            <span className="text-sm font-medium">{t("tokenLabel")}</span>
            <Input
              value={token}
              onChange={(e) => setToken(e.target.value)}
              placeholder="kr_live_..."
              className="font-mono"
            />
            <span className="text-xs text-muted-foreground">{t("tokenHint")}</span>
          </label>

          <div className="space-y-2">
            <span className="text-sm font-medium">{t("endpointLabel")}</span>
            <div className="space-y-2">
              {ENDPOINTS.map((ep) => {
                const active = ep.id === selected.id;
                return (
                  <button
                    key={ep.id}
                    type="button"
                    onClick={() => setSelected(ep)}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-lg border p-3 text-left transition-colors",
                      active
                        ? "border-primary bg-primary/5"
                        : "border-border hover:bg-muted/50",
                    )}
                  >
                    <span className={cn("w-14 shrink-0 font-mono text-xs font-bold", METHOD_TONE[ep.method])}>
                      {ep.method}
                    </span>
                    <code className="min-w-0 flex-1 truncate font-mono text-sm">
                      /v1{ep.path}
                    </code>
                    <span className="shrink-0 rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
                      {ep.scope}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {selected.kind === "body" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("bodyLabel")}</span>
              <textarea
                value={body}
                onChange={(e) => setBody(e.target.value)}
                rows={4}
                spellCheck={false}
                className="flex w-full rounded-md border border-input bg-card px-3 py-2 font-mono text-sm text-foreground shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              />
            </label>
          )}

          {selected.kind === "id" && (
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("idLabel")}</span>
              <Input
                value={resourceId}
                onChange={(e) => setResourceId(e.target.value)}
                placeholder={t("idPlaceholder")}
                className="font-mono"
              />
            </label>
          )}

          {error && (
            <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
          )}

          <Button onClick={send} disabled={loading} className="w-full">
            <Send className="h-4 w-4" />
            {loading ? t("sending") : t("send")}
          </Button>
        </Card>

        {/* Response */}
        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <span className="text-sm font-medium">{t("responseLabel")}</span>
            {result && (
              <Badge tone={statusTone(result.status)}>
                {result.status} {t(`statusHint.${statusTone(result.status)}`)}
              </Badge>
            )}
          </div>

          {!result ? (
            <p className="py-12 text-center text-sm text-muted-foreground">{t("responseEmpty")}</p>
          ) : (
            <>
              {(result.headers.limit || result.headers.remaining || result.headers.reset) && (
                <div className="flex flex-wrap items-center gap-2">
                  <Gauge className="h-4 w-4 text-muted-foreground" />
                  {result.headers.limit && (
                    <span className="rounded-md bg-muted px-2 py-1 text-xs">
                      {t("rate.limit")}: <span className="font-mono">{result.headers.limit}</span>
                    </span>
                  )}
                  {result.headers.remaining && (
                    <span className="rounded-md bg-muted px-2 py-1 text-xs">
                      {t("rate.remaining")}:{" "}
                      <span className="font-mono">{result.headers.remaining}</span>
                    </span>
                  )}
                  {result.headers.reset && (
                    <span className="rounded-md bg-muted px-2 py-1 text-xs">
                      {t("rate.reset")}:{" "}
                      <span className="font-mono">{result.headers.reset}s</span>
                    </span>
                  )}
                </div>
              )}

              <pre className="max-h-96 overflow-auto rounded-lg bg-zinc-950 p-4 font-mono text-xs leading-relaxed text-zinc-100">
                {JSON.stringify(result.json, null, 2)}
              </pre>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
