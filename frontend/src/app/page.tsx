"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { isAuthed } from "@/lib/api";

// Single entry point: route authenticated users to the dashboard, everyone else
// to login. Auth state lives in localStorage, so this runs on the client.
export default function Home() {
  const router = useRouter();
  const t = useTranslations("common");

  useEffect(() => {
    router.replace(isAuthed() ? "/tokens" : "/login");
  }, [router]);

  return (
    <div className="flex h-screen items-center justify-center text-sm text-muted-foreground">
      {t("loading")}
    </div>
  );
}
