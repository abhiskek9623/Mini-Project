"use client";

import type { Classification, Finding, ParsedEmail, ScoreBreakdown } from "@/lib/api";

interface ThreatScoreProps {
  parsed: ParsedEmail;
  findings: Finding[];
  score?: number | null;
  classification?: Classification;
  summary?: string;
  reasons?: string[];
  breakdown?: ScoreBreakdown;
  onReset: () => void;
}

function classificationStyles(classification: Classification): {
  badge: string;
  bar: string;
} {
  switch (classification) {
    case "Likely Phishing":
      return {
        badge:
          "border-red-300 bg-red-100 text-red-900 dark:border-red-800 dark:bg-red-950/70 dark:text-red-200",
        bar: "bg-red-600 dark:bg-red-500",
      };
    case "Suspicious":
      return {
        badge:
          "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200",
        bar: "bg-amber-500",
      };
    case "Low Risk":
      return {
        badge:
          "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200",
        bar: "bg-emerald-600 dark:bg-emerald-500",
      };
    case "Insufficient Evidence":
    default:
      return {
        badge:
          "border-[var(--desk-border)] bg-[var(--desk-surface-muted)] text-[var(--desk-ink)]",
        bar: "bg-zinc-400",
      };
  }
}

export function ThreatScore({
  parsed,
  findings,
  score,
  classification,
  summary,
  reasons,
  breakdown,
  onReset,
}: ThreatScoreProps) {
  const highCount = findings.filter((f) => f.severity === "high").length;
  const mediumCount = findings.filter((f) => f.severity === "medium").length;
  const lowCount = findings.filter((f) => f.severity === "low").length;

  const hasBackendVerdict =
    classification !== undefined || score !== undefined;
  const clampedScore =
    typeof score === "number" ? Math.max(0, Math.min(100, score)) : 0;
  const styles = classification
    ? classificationStyles(classification)
    : null;

  return (
    <section
      aria-label="Examination Overview"
      className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col gap-4 border-b border-[var(--desk-border)] pb-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0 space-y-2">
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--desk-ink-muted)]">
              Examination Overview
            </span>
            {classification && styles ? (
              <span
                className={`inline-flex items-center rounded-full border px-3 py-0.5 text-xs font-semibold ${styles.badge}`}
              >
                Classification: {classification}
              </span>
            ) : (
              <span className="inline-flex items-center rounded-full border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-0.5 text-xs font-medium text-[var(--desk-ink-muted)]">
                Scoring Not Supplied by Backend
              </span>
            )}
          </div>

          <h2 className="break-words text-xl font-semibold tracking-tight text-[var(--desk-ink)]">
            {parsed.subject || "No Subject Header"}
          </h2>

          <p className="break-all font-mono text-xs text-[var(--desk-ink-muted)]">
            Sender: {parsed.from_address || "Unavailable"}
          </p>
        </div>

        <button
          type="button"
          onClick={onReset}
          className="self-start shrink-0 rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-2 text-sm font-semibold text-[var(--desk-ink)] transition-colors hover:bg-zinc-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-700/60"
        >
          Analyze Another Email
        </button>
      </div>

      {/* Severity Counts */}
      <div className="mt-5 grid grid-cols-3 gap-3">
        <div className="rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-3 dark:border-red-900/60 dark:bg-red-950/30">
          <div className="text-xs font-medium text-red-900 dark:text-red-300">
            High Severity
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-red-950 dark:text-red-100">
            {highCount}
          </div>
        </div>
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-3 dark:border-amber-900/60 dark:bg-amber-950/30">
          <div className="text-xs font-medium text-amber-950 dark:text-amber-300">
            Medium Severity
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-amber-950 dark:text-amber-100">
            {mediumCount}
          </div>
        </div>
        <div className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3.5 py-3">
          <div className="text-xs font-medium text-[var(--desk-ink-muted)]">
            Low Severity
          </div>
          <div className="mt-0.5 font-mono text-2xl font-bold text-[var(--desk-ink)]">
            {lowCount}
          </div>
        </div>
      </div>

      {/* Optional Backend Score & Summary */}
      {hasBackendVerdict ? (
        <div className="mt-5 space-y-4 rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] p-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div className="flex items-baseline gap-2">
              <span className="font-mono text-3xl font-bold text-[var(--desk-ink)]">
                {typeof score === "number" ? score : "N/A"}
              </span>
              {typeof score === "number" ? (
                <span className="text-xs font-medium text-[var(--desk-ink-muted)]">
                  / 100 Heuristic Score
                </span>
              ) : null}
            </div>
            {summary ? (
              <p className="text-sm text-[var(--desk-ink)]">{summary}</p>
            ) : null}
          </div>

          {typeof score === "number" && styles ? (
            <div
              role="progressbar"
              aria-valuenow={clampedScore}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`Threat score ${clampedScore} out of 100`}
              className="h-2.5 w-full overflow-hidden rounded-full bg-zinc-200 dark:bg-zinc-800"
            >
              <div
                className={`h-full rounded-full transition-all duration-300 ${styles.bar}`}
                style={{ width: `${clampedScore}%` }}
              />
            </div>
          ) : null}

          {reasons && reasons.length > 0 ? (
            <ul className="space-y-1.5 text-xs text-[var(--desk-ink-muted)]">
              {reasons.map((reason, idx) => (
                <li key={`${idx}-${reason}`} className="flex items-start gap-2">
                  <span aria-hidden="true">&bull;</span>
                  <span>{reason}</span>
                </li>
              ))}
            </ul>
          ) : null}

          {breakdown ? (
            <div className="grid grid-cols-2 gap-2 border-t border-[var(--desk-border)] pt-3 text-xs sm:grid-cols-5">
              <div>
                <span className="text-[var(--desk-ink-muted)]">Header:</span>{" "}
                <strong className="font-mono">{breakdown.header_and_sender}/25</strong>
              </div>
              <div>
                <span className="text-[var(--desk-ink-muted)]">URLs:</span>{" "}
                <strong className="font-mono">{breakdown.url_indicators}/25</strong>
              </div>
              <div>
                <span className="text-[var(--desk-ink-muted)]">Rules:</span>{" "}
                <strong className="font-mono">{breakdown.rule_based_content}/20</strong>
              </div>
              <div>
                <span className="text-[var(--desk-ink-muted)]">ML:</span>{" "}
                <strong className="font-mono">{breakdown.ml_prediction}/15</strong>
              </div>
              <div>
                <span className="text-[var(--desk-ink-muted)]">Corroboration:</span>{" "}
                <strong className="font-mono">{breakdown.corroboration}/15</strong>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <p className="mt-4 rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3 text-xs text-[var(--desk-ink-muted)]">
          Threat scoring and classification are not available yet from this
          backend response. Review the severity counts and individual forensic
          findings below.
        </p>
      )}

      <p className="mt-4 text-xs text-[var(--desk-ink-muted)]">
        <strong>Notice:</strong> Absence of findings does not mean an email is
        safe. All outputs support manual investigation and do not prove
        maliciousness or attacker identity.
      </p>
    </section>
  );
}
