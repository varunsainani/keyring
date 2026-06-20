"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useTranslations } from "next-intl";
import { Menu, LogOut, ChevronDown } from "lucide-react";
import { ThemeToggle } from "./theme-toggle";
import { LanguageToggle } from "@/components/language-toggle";
import { initials } from "@/lib/utils";
import { cn } from "@/lib/utils";
import type { User } from "@/lib/api";

const TITLES: { prefix: string; label: string }[] = [
  { prefix: "/tokens", label: "tokens" },
  { prefix: "/playground", label: "playground" },
  { prefix: "/activity", label: "activity" },
];

export function Topbar({
  onMenu,
  user,
  onLogout,
}: {
  onMenu: () => void;
  user: User | null;
  onLogout: () => void;
}) {
  const pathname = usePathname();
  const t = useTranslations("topbar");
  const tn = useTranslations("nav");
  const match = TITLES.find((item) => pathname.startsWith(item.prefix));
  const title = match ? tn(match.label) : "Keyring";

  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClick);
    return () => document.removeEventListener("mousedown", onClick);
  }, []);

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center gap-3 border-b border-border bg-background/80 px-4 backdrop-blur-md sm:px-6">
      <button
        type="button"
        onClick={onMenu}
        aria-label={t("menu")}
        className="inline-flex h-9 w-9 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground lg:hidden"
      >
        <Menu className="h-5 w-5" />
      </button>

      <h1 className="text-base font-semibold tracking-tight sm:text-lg">{title}</h1>

      <div className="ml-auto flex items-center gap-2">
        <LanguageToggle />
        <ThemeToggle />

        <div className="relative" ref={ref}>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            className="inline-flex h-9 items-center gap-2 rounded-md border border-border px-1.5 pr-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
          >
            <span className="flex h-6 w-6 items-center justify-center rounded-md bg-primary/10 text-[11px] font-bold text-primary">
              {user ? initials(user.name) : "·"}
            </span>
            <span className="hidden max-w-[10rem] truncate sm:inline">
              {user?.name ?? t("account")}
            </span>
            <ChevronDown className="h-4 w-4 text-muted-foreground" />
          </button>

          {open && (
            <div className="absolute right-0 z-30 mt-1.5 w-56 overflow-hidden rounded-lg border border-border bg-popover p-1 shadow-lg">
              {user && (
                <div className="border-b border-border px-3 py-2.5">
                  <p className="truncate text-sm font-medium">{user.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                </div>
              )}
              <button
                type="button"
                onClick={() => {
                  setOpen(false);
                  onLogout();
                }}
                className={cn(
                  "mt-1 flex w-full items-center gap-2 rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground",
                )}
              >
                <LogOut className="h-4 w-4" />
                {t("logout")}
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
