"use client";

import { useEffect, useState, useSyncExternalStore } from "react";

import { DeliveryTimeline } from "@/components/DeliveryTimeline";
import { EmailInput } from "@/components/EmailInput";
import { FindingsList } from "@/components/FindingsList";
import { ThreatScore } from "@/components/ThreatScore";
import {
  ApiError,
  MAX_RAW_EMAIL_CHARS,
  analyzeEmail,
  type AnalyzeResponse,
} from "@/lib/api";

function subscribeToColorScheme(callback: () => void): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  media.addEventListener("change", callback);
  return () => media.removeEventListener("change", callback);
}

function getSystemDarkSnapshot(): boolean {
  return window.matchMedia("(prefers-color-scheme: dark)").matches;
}

export default function Home() {
  const [rawEmail, setRawEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalyzeResponse | null>(null);
  const [themeOverride, setThemeOverride] = useState<"light" | "dark" | null>(null);

  const systemDark = useSyncExternalStore(
    subscribeToColorScheme,
    getSystemDarkSnapshot,
    () => false
  );
  const isDark = themeOverride ? themeOverride === "dark" : systemDark;

  useEffect(() => {
    document.documentElement.classList.toggle("dark", isDark);
  }, [isDark]);

  function toggleTheme() {
    setThemeOverride(isDark ? "light" : "dark");
  }

  async function handleAnalyze() {
    if (isLoading) {
      return;
    }

    if (!rawEmail.trim()) {
      setValidationError("Please paste raw email content before analyzing.");
      setApiError(null);
      return;
    }

    if (rawEmail.length > MAX_RAW_EMAIL_CHARS) {
      setValidationError(
        `Input exceeds the ${MAX_RAW_EMAIL_CHARS.toLocaleString()} character limit.`
      );
      setApiError(null);
      return;
    }

    setValidationError(null);
    setApiError(null);
    setIsLoading(true);

    try {
      const response = await analyzeEmail(rawEmail);
      setResult(response);
    } catch (err) {
      // Keep rawEmail in memory so the user can edit or retry after any error
      if (err instanceof ApiError) {
        setApiError(err.message);
      } else {
        setApiError("An unexpected error occurred while analyzing the email.");
      }
      setResult(null);
    } finally {
      setIsLoading(false);
    }
  }

  function handleReset() {
    setRawEmail("");
    setValidationError(null);
    setApiError(null);
    setResult(null);
  }

  function handleInputChange(value: string) {
    setRawEmail(value);
    if (validationError && value.trim() && value.length <= MAX_RAW_EMAIL_CHARS) {
      setValidationError(null);
    }
  }

  return (
    <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <header className="mb-7 flex flex-col gap-4 border-b border-[var(--desk-border)] pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--desk-border)] bg-[var(--desk-surface)] px-3 py-1 text-xs font-medium text-[var(--desk-ink-muted)]">
            Forensic Examination Desk &middot; Local Prototype
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight text-[var(--desk-ink)] sm:text-3xl">
            Email Threat Detection &amp; Forensic Intelligence
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm leading-relaxed text-[var(--desk-ink-muted)]">
            Inspect raw email headers, authentication records, delivery hops,
            and static URLs locally without storing messages or contacting
            external links.
          </p>
        </div>

        <button
          type="button"
          onClick={toggleTheme}
          aria-pressed={isDark}
          aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          className="self-start shrink-0 rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--desk-ink)] transition-colors hover:bg-[var(--desk-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600"
        >
          {isDark ? "Light Desk" : "Dark Desk"}
        </button>
      </header>

      <div className="space-y-6">
        <EmailInput
          rawEmail={rawEmail}
          onChange={handleInputChange}
          onSubmit={handleAnalyze}
          onClear={handleReset}
          isLoading={isLoading}
          validationError={validationError}
        />

        {apiError ? (
          <section
            role="alert"
            className="desk-reveal rounded-xl border border-red-300 bg-red-50 p-5 text-sm text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            <h2 className="font-semibold">Analysis Error</h2>
            <p className="mt-1 break-words">{apiError}</p>
          </section>
        ) : null}

        {result ? (
          <div className="space-y-6">
            <ThreatScore
              parsed={result.parsed}
              findings={result.findings}
              score={result.score}
              classification={result.classification}
              summary={result.summary}
              reasons={result.reasons}
              breakdown={result.score_breakdown}
              onReset={handleReset}
            />
            <DeliveryTimeline receivedHeaders={result.parsed.received} />
            <FindingsList
              findings={result.findings}
              authentication={result.authentication}
              urls={result.urls}
              parsed={result.parsed}
              contentAnalysis={result.content_analysis}
            />
          </div>
        ) : null}
      </div>
    </main>
  );
}
