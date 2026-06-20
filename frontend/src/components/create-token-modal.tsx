"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { X, Copy, Check, AlertTriangle, FlaskConical } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { createToken, type AvailableScope } from "@/lib/api";
import { SCOPE_KEY } from "@/lib/scopes";

const EXPIRY_OPTIONS = [undefined, 7, 30, 90, 365] as const;

export function CreateTokenModal({
  availableScopes,
  onClose,
  onCreated,
}: {
  availableScopes: AvailableScope[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const t = useTranslations("tokens");
  const ts = useTranslations("tokens.scopes");
  const router = useRouter();

  const [name, setName] = useState("");
  const [scopes, setScopes] = useState<string[]>([]);
  const [expiresInDays, setExpiresInDays] = useState<number | undefined>(undefined);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [plaintext, setPlaintext] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  function toggleScope(scope: string) {
    setScopes((prev) =>
      prev.includes(scope) ? prev.filter((s) => s !== scope) : [...prev, scope],
    );
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim()) {
      setError(t("create.nameRequired"));
      return;
    }
    if (scopes.length === 0) {
      setError(t("create.scopesRequired"));
      return;
    }
    setLoading(true);
    try {
      const { plaintext: raw } = await createToken({ name: name.trim(), scopes, expiresInDays });
      setPlaintext(raw);
    } catch (err) {
      setError(err instanceof Error ? err.message : t("create.errorFallback"));
      setLoading(false);
    }
  }

  async function copy() {
    if (!plaintext) return;
    try {
      await navigator.clipboard.writeText(plaintext);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard can be blocked; the value is selectable in the box regardless.
    }
  }

  function useInPlayground() {
    if (plaintext) sessionStorage.setItem("keyring_playground_token", plaintext);
    router.push("/playground");
  }

  function done() {
    onCreated();
    onClose();
  }

  function scopeLabel(scope: string) {
    const key = SCOPE_KEY[scope];
    return key ? ts(`${key}.label`) : scope;
  }
  function scopeDesc(scope: string) {
    const key = SCOPE_KEY[scope];
    return key ? ts(`${key}.desc`) : "";
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/50" onClick={plaintext ? undefined : onClose} aria-hidden />
      <div className="relative z-10 w-full max-w-lg rounded-xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <h2 className="text-base font-semibold tracking-tight">
            {plaintext ? t("reveal.title") : t("create.title")}
          </h2>
          {!plaintext && (
            <button
              type="button"
              onClick={onClose}
              aria-label={t("create.close")}
              className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {plaintext ? (
          // --- Reveal state ---------------------------------------------------
          <div className="space-y-4 p-5">
            <div className="flex items-start gap-2.5 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-3 text-sm text-warning">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <p>{t("reveal.warning")}</p>
            </div>

            <div className="flex items-stretch gap-2">
              <code className="min-w-0 flex-1 break-all rounded-md border border-border bg-muted px-3 py-2.5 font-mono text-sm text-foreground">
                {plaintext}
              </code>
              <Button type="button" variant="outline" size="icon" onClick={copy} aria-label={t("reveal.copy")}>
                {copied ? <Check className="h-4 w-4 text-success" /> : <Copy className="h-4 w-4" />}
              </Button>
            </div>

            <div className="flex flex-col gap-2 pt-1 sm:flex-row sm:justify-end">
              <Button type="button" variant="outline" onClick={useInPlayground}>
                <FlaskConical className="h-4 w-4" />
                {t("reveal.usePlayground")}
              </Button>
              <Button type="button" onClick={done}>
                {t("reveal.done")}
              </Button>
            </div>
          </div>
        ) : (
          // --- Create form ----------------------------------------------------
          <form onSubmit={onSubmit} className="space-y-5 p-5">
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("create.nameLabel")}</span>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder={t("create.namePlaceholder")}
                autoFocus
              />
            </label>

            <div className="space-y-2">
              <span className="text-sm font-medium">{t("create.scopesLabel")}</span>
              <div className="space-y-2">
                {availableScopes.map((s) => {
                  const checked = scopes.includes(s.scope);
                  return (
                    <label
                      key={s.scope}
                      className="flex cursor-pointer items-start gap-3 rounded-lg border border-border p-3 transition-colors hover:bg-muted/50"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleScope(s.scope)}
                        className="mt-0.5 h-4 w-4 shrink-0 accent-[var(--primary)]"
                      />
                      <div className="min-w-0">
                        <p className="text-sm font-medium leading-tight">{scopeLabel(s.scope)}</p>
                        <p className="text-xs text-muted-foreground">{scopeDesc(s.scope)}</p>
                        <code className="mt-1 inline-block font-mono text-[11px] text-muted-foreground">
                          {s.scope}
                        </code>
                      </div>
                    </label>
                  );
                })}
              </div>
            </div>

            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("create.expiryLabel")}</span>
              <select
                value={expiresInDays === undefined ? "never" : String(expiresInDays)}
                onChange={(e) =>
                  setExpiresInDays(e.target.value === "never" ? undefined : Number(e.target.value))
                }
                className="flex h-9 w-full rounded-md border border-input bg-card px-3 text-sm text-foreground shadow-sm transition-colors focus-visible:border-ring focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring/30"
              >
                {EXPIRY_OPTIONS.map((opt) => (
                  <option key={opt ?? "never"} value={opt === undefined ? "never" : String(opt)}>
                    {opt === undefined ? t("expiry.never") : t("expiry.days", { count: opt })}
                  </option>
                ))}
              </select>
            </label>

            {error && (
              <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
            )}

            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
                {t("create.cancel")}
              </Button>
              <Button type="submit" disabled={loading}>
                {loading ? t("create.submitLoading") : t("create.submit")}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
