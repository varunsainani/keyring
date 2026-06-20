"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AuthAside } from "@/components/auth-aside";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { login, isAuthed, DEMO_EMAIL, DEMO_PASSWORD } from "@/lib/api";

export default function LoginPage() {
  const t = useTranslations("auth.login");
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);

  useEffect(() => {
    if (isAuthed()) router.replace("/tokens");
  }, [router]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      await login(email, password);
      router.replace("/tokens");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errorFallback"));
      setLoading(false);
    }
  }

  async function enterDemo() {
    // Sign in with the seeded demo account. If the creds aren't configured,
    // do nothing rather than send an obviously-broken request.
    if (!DEMO_EMAIL || !DEMO_PASSWORD) return;
    setError("");
    setDemoLoading(true);
    try {
      await login(DEMO_EMAIL, DEMO_PASSWORD);
      router.replace("/tokens");
    } catch (err) {
      setError(err instanceof Error ? err.message : t("errorFallback"));
      setDemoLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen">
      <AuthAside />
      <div className="flex w-full flex-col items-center justify-center px-6 py-12 lg:w-1/2">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Logo />
          </div>
          <h2 className="text-2xl font-semibold tracking-tight">{t("heading")}</h2>
          <p className="mt-1 text-sm text-muted-foreground">{t("subtitle")}</p>

          {DEMO_EMAIL && DEMO_PASSWORD && (
            <>
              <Button onClick={enterDemo} disabled={demoLoading || loading} className="mt-6 w-full">
                {demoLoading ? t("demoLoading") : t("demoCta")}
                {!demoLoading && <ArrowRight className="h-4 w-4" />}
              </Button>

              <div className="my-6 flex items-center gap-3">
                <span className="h-px flex-1 bg-border" />
                <span className="text-xs uppercase tracking-wider text-muted-foreground">
                  {t("divider")}
                </span>
                <span className="h-px flex-1 bg-border" />
              </div>
            </>
          )}

          <form onSubmit={onSubmit} className={DEMO_EMAIL && DEMO_PASSWORD ? "space-y-4" : "mt-6 space-y-4"}>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("email")}</span>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
              />
            </label>
            <label className="block space-y-1.5">
              <span className="text-sm font-medium">{t("password")}</span>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
              />
            </label>

            {error && (
              <p className="rounded-md bg-danger/10 px-3 py-2 text-sm text-danger">{error}</p>
            )}

            <Button
              type="submit"
              variant={DEMO_EMAIL && DEMO_PASSWORD ? "outline" : "primary"}
              disabled={loading || demoLoading}
              className="w-full"
            >
              {loading ? t("submitLoading") : t("submit")}
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-muted-foreground">
            {t("signupPrompt")}{" "}
            <Link href="/register" className="font-medium text-primary hover:underline">
              {t("signupLink")}
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
