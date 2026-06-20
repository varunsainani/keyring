import { cn } from "@/lib/utils";

export function Logo({ showText = true, className }: { showText?: boolean; className?: string }) {
  return (
    <div className={cn("flex items-center gap-2.5", className)}>
      <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
          {/* A key: ring + shaft + teeth. */}
          <circle cx="8" cy="8" r="4.25" stroke="currentColor" strokeWidth="2" />
          <path
            d="M11 11l8 8M16.5 16.5l2-2M14 14l2-2"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>
      {showText && <span className="text-[15px] font-semibold tracking-tight">Keyring</span>}
    </div>
  );
}
