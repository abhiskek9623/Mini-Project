"use client";

import { Check, Copy } from "lucide-react";
import { useState, type ReactNode } from "react";

export function Panel({
  title,
  icon,
  aside,
  children,
  className = "",
}: {
  title?: string;
  icon?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rise min-w-0 rounded-2xl border border-line bg-panel p-5 shadow-xl shadow-black/5 backdrop-blur-xl sm:p-6 ${className}`}
    >
      {title && (
        <header className="mb-4 flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-muted">
            {icon}
            {title}
          </h2>
          {aside}
        </header>
      )}
      {children}
    </section>
  );
}

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard blocked: nothing to do */
    }
  };
  return (
    <button
      type="button"
      onClick={copy}
      aria-label={`${label} to clipboard`}
      className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-line px-2.5 py-1.5 text-xs font-medium transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-accent"
    >
      {copied ? <Check className="h-3.5 w-3.5" aria-hidden /> : <Copy className="h-3.5 w-3.5" aria-hidden />}
      {copied ? "Copied" : label}
    </button>
  );
}
