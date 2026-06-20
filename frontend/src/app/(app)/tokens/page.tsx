"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { KeyRound, Plus, Trash2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { CreateTokenModal } from "@/components/create-token-modal";
import { useAppFormat } from "@/i18n/use-app-format";
import {
  listTokens,
  revokeToken,
  type Token,
  type AvailableScope,
  type TokenStatus,
} from "@/lib/api";

const STATUS_TONE: Record<TokenStatus, BadgeTone> = {
  active: "success",
  revoked: "neutral",
  expired: "warning",
};

export default function TokensPage() {
  const t = useTranslations("tokens");
  const fmt = useAppFormat();
  const NOW = useMemo(() => Date.now(), []);

  const [tokens, setTokens] = useState<Token[]>([]);
  const [availableScopes, setAvailableScopes] = useState<AvailableScope[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showCreate, setShowCreate] = useState(false);
  const [revoking, setRevoking] = useState<string | null>(null);

  async function load() {
    setError("");
    try {
      const data = await listTokens();
      setTokens(data.tokens);
      setAvailableScopes(data.availableScopes);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("loadError"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function onRevoke(token: Token) {
    if (!window.confirm(t("revokeConfirm", { name: token.name }))) return;
    setRevoking(token.id);
    try {
      await revokeToken(token.id);
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : t("revokeError"));
    } finally {
      setRevoking(null);
    }
  }

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={t("title")}
        description={t("subtitle")}
        actions={
          <Button onClick={() => setShowCreate(true)}>
            <Plus className="h-4 w-4" />
            {t("newToken")}
          </Button>
        }
      />

      {error && (
        <p className="mt-6 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : tokens.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <KeyRound className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">{t("empty.title")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("empty.subtitle")}</p>
            </div>
            <Button onClick={() => setShowCreate(true)} className="mt-1">
              <Plus className="h-4 w-4" />
              {t("newToken")}
            </Button>
          </Card>
        ) : (
          <div className="space-y-3">
            {tokens.map((token) => (
              <Card key={token.id} className="p-4 sm:p-5">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2.5">
                      <h3 className="text-sm font-semibold tracking-tight">{token.name}</h3>
                      <Badge tone={STATUS_TONE[token.status]}>{t(`status.${token.status}`)}</Badge>
                    </div>

                    <code className="block font-mono text-sm text-muted-foreground">
                      {token.masked}
                    </code>

                    <div className="flex flex-wrap gap-1.5">
                      {token.scopes.map((scope) => (
                        <span
                          key={scope}
                          className="inline-flex items-center rounded-md bg-muted px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground"
                        >
                          {scope}
                        </span>
                      ))}
                    </div>

                    <dl className="flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted-foreground">
                      <div className="flex gap-1.5">
                        <dt>{t("lastUsed")}:</dt>
                        <dd className="text-foreground/80">
                          {token.lastUsedAt
                            ? fmt.relativeTime(token.lastUsedAt, NOW)
                            : t("never")}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>{t("expires")}:</dt>
                        <dd className="text-foreground/80">
                          {token.expiresAt ? fmt.date(token.expiresAt) : t("never")}
                        </dd>
                      </div>
                      <div className="flex gap-1.5">
                        <dt>{t("created")}:</dt>
                        <dd className="text-foreground/80">{fmt.date(token.createdAt)}</dd>
                      </div>
                    </dl>
                  </div>

                  {token.status === "active" && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onRevoke(token)}
                      disabled={revoking === token.id}
                      className="shrink-0 text-danger hover:bg-danger/10"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {revoking === token.id ? t("revoking") : t("revoke")}
                    </Button>
                  )}
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>

      {showCreate && (
        <CreateTokenModal
          availableScopes={availableScopes}
          onClose={() => setShowCreate(false)}
          onCreated={load}
        />
      )}
    </div>
  );
}
