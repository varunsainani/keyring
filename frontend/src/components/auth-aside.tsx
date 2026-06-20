"use client";

import { KeyRound, ScrollText, Gauge } from "lucide-react";
import { useTranslations } from "next-intl";
import { Logo } from "./logo";

export function AuthAside() {
  const t = useTranslations("auth.aside");
  const points = [
    { icon: KeyRound, title: t("scopedTitle"), desc: t("scopedDesc") },
    { icon: ScrollText, title: t("auditTitle"), desc: t("auditDesc") },
    { icon: Gauge, title: t("rateTitle"), desc: t("rateDesc") },
  ];
  return (
    <div className="relative hidden w-1/2 flex-col justify-between overflow-hidden bg-zinc-950 p-12 text-white lg:flex">
      <div className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-indigo-500/25 blur-3xl" />
      <div className="pointer-events-none absolute -bottom-32 right-0 h-96 w-96 rounded-full bg-violet-600/20 blur-3xl" />

      <div className="relative">
        <Logo />
      </div>

      <div className="relative max-w-md space-y-8">
        <h1 className="text-3xl font-semibold leading-tight tracking-tight">{t("headline")}</h1>
        <ul className="space-y-5">
          {points.map((p) => {
            const Icon = p.icon;
            return (
              <li key={p.title} className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <Icon className="h-[18px] w-[18px]" />
                </div>
                <div>
                  <p className="font-medium">{p.title}</p>
                  <p className="text-sm text-white/55">{p.desc}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="relative text-xs text-white/40">{t("copyright", { year: 2026 })}</p>
    </div>
  );
}
