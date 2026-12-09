"use client";

import { useState } from "react";
import type {
  Authentication,
  AuthenticationStatus,
  ContentAnalysis,
  Finding,
  ParsedEmail,
  Severity,
  URLResult,
} from "@/lib/api";

interface FindingsListProps {
  findings: Finding[];
  authentication: Authentication;
  urls: URLResult[];
  parsed: ParsedEmail;
  contentAnalysis?: ContentAnalysis;
}

const SEVERITY_ORDER: Record<Severity, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

function severityBadge(severity: Severity): { label: string; className: string } {
  switch (severity) {
    case "high":
      return {
        label: "High",
        className:
          "border-red-300 bg-red-100 text-red-900 dark:border-red-800 dark:bg-red-950/70 dark:text-red-200",
      };
    case "medium":
      return {
        label: "Medium",
        className:
          "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200",
      };
    case "low":
    default:
      return {
        label: "Low",
        className:
          "border-[var(--desk-border)] bg-[var(--desk-surface-muted)] text-[var(--desk-ink)]",
      };
  }
}

function authBadge(status: AuthenticationStatus): {
  label: string;
  note: string;
  className: string;
} {
  switch (status) {
    case "pass":
      return {
        label: "Pass",
        note: "Header reported pass",
        className:
          "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200",
      };
    case "fail":
      return {
        label: "Fail",
        note: "Header reported fail",
        className:
          "border-red-300 bg-red-100 text-red-900 dark:border-red-800 dark:bg-red-950/70 dark:text-red-200",
      };
    case "neutral":
      return {
        label: "Neutral",
        note: "Header reported neutral",
        className:
          "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200",
      };
    case "none":
      return {
        label: "None",
        note: "No policy/signature",
        className:
          "border-[var(--desk-border)] bg-[var(--desk-surface-muted)] text-[var(--desk-ink-muted)]",
      };
    case "unavailable":
    default:
      // Unavailable must not look like a failure
      return {
        label: "Unavailable",
        note: "Not present in pasted headers",
        className:
          "border-[var(--desk-border)] bg-[var(--desk-surface-muted)] text-[var(--desk-ink-muted)]",
      };
  }
}

export function FindingsList({
  findings,
  authentication,
  urls,
  parsed,
  contentAnalysis,
}: FindingsListProps) {
  const [severityFilter, setSeverityFilter] = useState<"all" | Severity>("all");
  const [expandedFindings, setExpandedFindings] = useState<Record<number, boolean>>({});
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const sortedFindings = [...findings]
    .map((finding, originalIdx) => ({ finding, originalIdx }))
    .sort(
      (a, b) =>
        SEVERITY_ORDER[a.finding.severity] - SEVERITY_ORDER[b.finding.severity]
    );

  const visibleFindings =
    severityFilter === "all"
      ? sortedFindings
      : sortedFindings.filter(({ finding }) => finding.severity === severityFilter);

  function toggleEvidence(index: number) {
    setExpandedFindings((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  }

  async function handleCopyUrl(url: string) {
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(url);
      setTimeout(() => {
        setCopiedUrl((current) => (current === url ? null : current));
      }, 2000);
    } catch {
      // Clipboard API may be unavailable in non-HTTPS contexts
    }
  }

  const headerRows = [
    { label: "From", value: parsed.from_address },
    { label: "To", value: parsed.to_address },
    { label: "Reply-To", value: parsed.reply_to },
    { label: "Return-Path", value: parsed.return_path },
    { label: "Subject", value: parsed.subject },
    { label: "Date", value: parsed.date },
    { label: "Message-ID", value: parsed.message_id },
  ];

  return (
    <div className="space-y-6">
      {/* Authentication Results */}
      <section
        aria-label="Supplied Authentication Headers"
        className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold tracking-tight text-[var(--desk-ink)]">
            Authentication Headers
          </h2>
          <span className="text-xs text-[var(--desk-ink-muted)]">
            Pasted headers only &middot; No DNS verification
          </span>
        </div>

        <dl className="mt-4 grid gap-3 sm:grid-cols-3">
          {(["spf", "dkim", "dmarc"] as const).map((mech) => {
            const badge = authBadge(authentication[mech]);
            return (
              <div
                key={mech}
                className="flex items-center justify-between gap-3 rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3"
              >
                <div>
                  <dt className="font-mono text-sm font-bold uppercase text-[var(--desk-ink)]">
                    {mech}
                  </dt>
                  <dd className="text-[11px] text-[var(--desk-ink-muted)]">
                    {badge.note}
                  </dd>
                </div>
                <span
                  className={`shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                >
                  {badge.label}
                </span>
              </div>
            );
          })}
        </dl>
      </section>

      {/* Findings with Filter + Expandable Evidence */}
      <section
        aria-label="Forensic Findings"
        className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
      >
        <div className="flex flex-col gap-3 border-b border-[var(--desk-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-tight text-[var(--desk-ink)]">
              Findings ({visibleFindings.length}
              {severityFilter !== "all" ? ` of ${findings.length}` : ""})
            </h2>
            <p className="mt-0.5 text-xs text-[var(--desk-ink-muted)]">
              Sorted by severity. Expand any item to inspect supporting raw
              evidence.
            </p>
          </div>

          <div
            role="group"
            aria-label="Filter findings by severity"
            className="flex flex-wrap gap-1.5"
          >
            {(["all", "high", "medium", "low"] as const).map((level) => {
              const active = severityFilter === level;
              return (
                <button
                  key={level}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSeverityFilter(level)}
                  className={`rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 ${
                    active
                      ? "border-zinc-900 bg-zinc-900 text-white dark:border-zinc-100 dark:bg-zinc-100 dark:text-zinc-950"
                      : "border-[var(--desk-border)] bg-[var(--desk-surface-muted)] text-[var(--desk-ink)] hover:bg-zinc-200/60 dark:hover:bg-zinc-700/60"
                  }`}
                >
                  {level}
                </button>
              );
            })}
          </div>
        </div>

        {visibleFindings.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3 text-sm text-[var(--desk-ink-muted)]">
            {findings.length === 0
              ? "No header, URL, or content-rule findings were reported. Remember: no findings does not mean the email is safe."
              : "No findings match the selected severity filter."}
          </p>
        ) : (
          <ul className="mt-4 divide-y divide-[var(--desk-border)]">
            {visibleFindings.map(({ finding, originalIdx }) => {
              const badge = severityBadge(finding.severity);
              const isExpanded = Boolean(expandedFindings[originalIdx]);

              return (
                <li key={`${originalIdx}-${finding.reason}`} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                        <span className="text-xs font-medium text-[var(--desk-ink-muted)]">
                          {finding.category}
                        </span>
                      </div>
                      <p className="text-sm font-medium text-[var(--desk-ink)]">
                        {finding.reason}
                      </p>
                    </div>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => toggleEvidence(originalIdx)}
                      className="self-start shrink-0 rounded-md border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-1 text-xs font-medium text-[var(--desk-ink)] transition-colors hover:bg-zinc-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-700/60"
                    >
                      {isExpanded ? "Hide Evidence" : "View Evidence"}
                    </button>
                  </div>

                  {isExpanded ? (
                    <pre className="desk-reveal mt-2.5 overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3.5 py-2.5 font-mono text-xs text-[var(--desk-ink)]">
                      {finding.evidence}
                    </pre>
                  ) : null}
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* Extracted URLs with Copy Button (Never Clickable) */}
      <section
        aria-label="Extracted URLs"
        className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
      >
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-semibold tracking-tight text-[var(--desk-ink)]">
            Extracted URLs ({urls.length})
          </h2>
          <span className="text-xs text-[var(--desk-ink-muted)]">
            Static inspection only &middot; Non-clickable plain text
          </span>
        </div>

        {urls.length === 0 ? (
          <p className="mt-4 rounded-lg border border-dashed border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3 text-sm text-[var(--desk-ink-muted)]">
            No URLs were extracted from the email body.
          </p>
        ) : (
          <ul className="mt-4 space-y-3">
            {urls.map((item, idx) => (
              <li
                key={`${idx}-${item.url}`}
                className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] p-4"
              >
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <code className="min-w-0 break-all rounded bg-[var(--desk-surface)] px-2.5 py-1.5 font-mono text-xs font-semibold text-[var(--desk-ink)] ring-1 ring-[var(--desk-border)]">
                    {item.url}
                  </code>
                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                        item.suspicious
                          ? "border-amber-300 bg-amber-100 text-amber-950 dark:border-amber-700 dark:bg-amber-950/70 dark:text-amber-200"
                          : "border-emerald-300 bg-emerald-100 text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/70 dark:text-emerald-200"
                      }`}
                    >
                      {item.suspicious ? "Suspicious Pattern" : "No Static Warning"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyUrl(item.url)}
                      aria-label={`Copy URL ${item.url}`}
                      className="rounded-md border border-[var(--desk-border)] bg-[var(--desk-surface)] px-2.5 py-1 text-xs font-medium text-[var(--desk-ink)] transition-colors hover:bg-zinc-200/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 dark:hover:bg-zinc-700/60"
                    >
                      {copiedUrl === item.url ? "Copied" : "Copy"}
                    </button>
                  </div>
                </div>
                <p className="mt-2 text-xs text-[var(--desk-ink)]">
                  {item.reason}
                </p>
                {item.evidence && item.evidence !== item.url ? (
                  <p className="mt-1 break-all font-mono text-[11px] text-[var(--desk-ink-muted)]">
                    Evidence: {item.evidence}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Optional Hybrid NLP Output (only if backend includes content_analysis) */}
      {contentAnalysis ? (
        <section
          aria-label="Hybrid NLP Analysis"
          className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold tracking-tight text-[var(--desk-ink)]">
                Hybrid NLP Content Analysis
              </h2>
              <p className="mt-0.5 text-xs text-[var(--desk-ink-muted)]">
                Local ML prediction is an indicator only, not proof.
              </p>
            </div>
            <span className="rounded-full border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-1 font-mono text-xs font-semibold text-[var(--desk-ink)]">
              ML: {contentAnalysis.ml_prediction}
              {typeof contentAnalysis.ml_confidence === "number"
                ? ` (${Math.round(contentAnalysis.ml_confidence * 100)}%)`
                : ""}
            </span>
          </div>

          {contentAnalysis.suspicious_phrases.length > 0 ? (
            <ul className="mt-4 space-y-2.5">
              {contentAnalysis.suspicious_phrases.map((phrase, idx) => (
                <li
                  key={`${idx}-${phrase.category}-${phrase.phrase.slice(0, 24)}`}
                  className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] p-3.5"
                >
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-[var(--desk-ink-muted)]">
                    {phrase.category}
                  </div>
                  <blockquote className="mt-1 break-words border-l-2 border-amber-500 pl-3 font-mono text-xs text-[var(--desk-ink)]">
                    {phrase.phrase}
                  </blockquote>
                  <p className="mt-1 text-xs text-[var(--desk-ink-muted)]">
                    {phrase.reason}
                  </p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-xs text-[var(--desk-ink-muted)]">
              No suspicious phrases matched the rule-based patterns.
            </p>
          )}
        </section>
      ) : null}

      {/* Collapsible Parsed Headers & Plain Text Body */}
      <section
        aria-label="Raw Parsed Evidence"
        className="space-y-3"
      >
        <details className="rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs">
          <summary className="cursor-pointer select-none text-sm font-semibold text-[var(--desk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            Parsed Email Headers
          </summary>
          <dl className="mt-4 space-y-2 text-xs">
            {headerRows.map((row) => (
              <div
                key={row.label}
                className="flex flex-col gap-0.5 border-b border-[var(--desk-border)] pb-2 last:border-b-0 sm:flex-row sm:justify-between sm:gap-4"
              >
                <dt className="shrink-0 font-semibold text-[var(--desk-ink-muted)]">
                  {row.label}
                </dt>
                <dd className="break-all font-mono text-[var(--desk-ink)] sm:text-right">
                  {row.value || "Unavailable"}
                </dd>
              </div>
            ))}
            {parsed.authentication_results.length > 0 ? (
              <div className="pt-1">
                <dt className="font-semibold text-[var(--desk-ink-muted)]">
                  Raw Authentication-Results
                </dt>
                <dd className="mt-1 space-y-1">
                  {parsed.authentication_results.map((val, i) => (
                    <pre
                      key={`${i}-${val.slice(0, 20)}`}
                      className="overflow-x-auto whitespace-pre-wrap break-all rounded border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-2 font-mono text-[11px] text-[var(--desk-ink)]"
                    >
                      {val}
                    </pre>
                  ))}
                </dd>
              </div>
            ) : null}
          </dl>
        </details>

        <details className="rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs">
          <summary className="cursor-pointer select-none text-sm font-semibold text-[var(--desk-ink)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600">
            Plain-Text Body (Escaped Text Only)
          </summary>
          <pre className="mt-4 overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] p-4 font-mono text-xs leading-relaxed text-[var(--desk-ink)]">
            {parsed.plain_text_body || "No plain-text body part present."}
          </pre>
          {parsed.html_body ? (
            <div className="mt-3">
              <p className="mb-1.5 text-xs font-medium text-[var(--desk-ink-muted)]">
                Raw HTML Part (shown strictly as escaped source text, never rendered):
              </p>
              <pre className="overflow-x-auto whitespace-pre-wrap break-words rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] p-4 font-mono text-[11px] leading-relaxed text-[var(--desk-ink-muted)]">
                {parsed.html_body}
              </pre>
            </div>
          ) : null}
        </details>
      </section>
    </div>
  );
}
