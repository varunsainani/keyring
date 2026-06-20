"use client";

import { useEffect, useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import {
  KeyRound,
  Trash2,
  Activity as ActivityIcon,
  LogIn,
  UserPlus,
  type LucideIcon,
} from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { useAppFormat } from "@/i18n/use-app-format";
import { getAudit, type AuditEvent } from "@/lib/api";

const ICONS: Record<string, LucideIcon> = {
  "token.created": KeyRound,
  "token.revoked": Trash2,
  "token.used": ActivityIcon,
  "auth.login": LogIn,
  "auth.register": UserPlus,
};

const ICON_TONE: Record<string, string> = {
  "token.created": "bg-success/10 text-success",
  "token.revoked": "bg-danger/10 text-danger",
  "token.used": "bg-primary/10 text-primary",
  "auth.login": "bg-muted text-muted-foreground",
  "auth.register": "bg-accent text-accent-foreground",
};

export default function ActivityPage() {
  const t = useTranslations("activity");
  const fmt = useAppFormat();
  const NOW = useMemo(() => Date.now(), []);

  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    getAudit()
      .then((data) => setEvents(data.events))
      .catch((err) => setError(err instanceof Error ? err.message : t("loadError")))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function label(e: AuditEvent) {
    const name = e.tokenName ?? "";
    switch (e.action) {
      case "token.created":
        return t("actions.tokenCreated", { name });
      case "token.revoked":
        return t("actions.tokenRevoked", { name });
      case "token.used":
        return t("actions.tokenUsed");
      case "auth.login":
        return t("actions.login");
      case "auth.register":
        return t("actions.register");
      default:
        return e.action;
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title={t("title")} description={t("subtitle")} />

      {error && (
        <p className="mt-6 rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
      )}

      <div className="mt-6">
        {loading ? (
          <p className="text-sm text-muted-foreground">{t("loading")}</p>
        ) : events.length === 0 ? (
          <Card className="flex flex-col items-center justify-center gap-3 px-6 py-16 text-center">
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <ActivityIcon className="h-6 w-6" />
            </div>
            <div>
              <p className="font-medium">{t("empty.title")}</p>
              <p className="mt-1 text-sm text-muted-foreground">{t("empty.subtitle")}</p>
            </div>
          </Card>
        ) : (
          <Card className="divide-y divide-border">
            {events.map((e) => {
              const Icon = ICONS[e.action] ?? ActivityIcon;
              const tone = ICON_TONE[e.action] ?? "bg-muted text-muted-foreground";
              return (
                <div key={e.id} className="flex items-center gap-3 px-4 py-3.5 sm:px-5">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${tone}`}
                  >
                    <Icon className="h-[18px] w-[18px]" />
                  </div>
                  <p className="min-w-0 flex-1 truncate text-sm">{label(e)}</p>
                  <time className="shrink-0 text-xs text-muted-foreground" dateTime={e.createdAt}>
                    {fmt.relativeTime(e.createdAt, NOW)}
                  </time>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </div>
  );
}
