"use client";

import {
  AlertTriangle,
  FileText,
  Info,
  Link2,
  Mail,
  Route,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  ShieldX,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { AnalysisResponse, AuthState, Finding, Severity } from "@/lib/api";
import { CopyButton, Panel } from "./primitives";

const SEVERITY: Record<Severity, { label: string; chip: string; icon: ReactNode; rank: number }> = {
  high: {
    label: "High",
    rank: 0,
    chip: "bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300",
    icon: <ShieldAlert className="h-4 w-4" aria-hidden />,
  },
  medium: {
    label: "Medium",
    rank: 1,
    chip: "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300",
    icon: <AlertTriangle className="h-4 w-4" aria-hidden />,
  },
  low: {
    label: "Low",
    rank: 2,
    chip: "bg-sky-500/15 text-sky-700 ring-sky-500/30 dark:text-sky-300",
    icon: <Info className="h-4 w-4" aria-hidden />,
  },
};

const AUTH: Record<AuthState, { label: string; chip: string; icon: ReactNode }> = {
  pass: { label: "Pass", chip: "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300", icon: <ShieldCheck className="h-4 w-4" aria-hidden /> },
  fail: { label: "Fail", chip: "bg-rose-500/15 text-rose-700 ring-rose-500/30 dark:text-rose-300", icon: <ShieldX className="h-4 w-4" aria-hidden /> },
  neutral: { label: "Neutral", chip: "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300", icon: <ShieldQuestion className="h-4 w-4" aria-hidden /> },
  none: { label: "None", chip: "bg-amber-500/15 text-amber-700 ring-amber-500/30 dark:text-amber-300", icon: <ShieldQuestion className="h-4 w-4" aria-hidden /> },
  unavailable: { label: "Not provided", chip: "bg-foreground/10 text-muted ring-foreground/15", icon: <ShieldQuestion className="h-4 w-4" aria-hidden /> },
};

function Chip({ className, children }: { className: string; children: ReactNode }) {
  return (
    <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ring-inset ${className}`}>
      {children}
    </span>
  );
}

const orDash = (v: string | null | undefined) => (v && v.trim() ? v : "Not provided");

/** Pull "from X by Y; date" out of a Received header for display. */
function parseHop(raw: string) {
  const [route, ...rest] = raw.split(";");
  const from = /\bfrom\s+(\S+)/i.exec(route)?.[1];
  const by = /\bby\s+(\S+)/i.exec(route)?.[1];
  return { from, by, when: rest.join(";").trim() || undefined, raw };
}

function ScoreRing({ score }: { score: number }) {
  const clamped = Math.max(0, Math.min(100, score));
  const r = 52;
  const c = 2 * Math.PI * r;
  const tone = clamped >= 60 ? "text-rose-500" : clamped >= 30 ? "text-amber-500" : "text-emerald-500";
  return (
    <div className="relative h-32 w-32 shrink-0" role="img" aria-label={`Risk score ${clamped} out of 100`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <circle cx="60" cy="60" r={r} fill="none" strokeWidth="10" className="stroke-foreground/10" />
        <circle
          cx="60" cy="60" r={r} fill="none" strokeWidth="10" strokeLinecap="round"
          strokeDasharray={c} strokeDashoffset={c * (1 - clamped / 100)}
          className={`stroke-current transition-[stroke-dashoffset] duration-700 ${tone}`}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-3xl font-bold tabular-nums">{clamped}</span>
        <span className="text-xs text-muted">/ 100 risk</span>
      </div>
    </div>
  );
}

export function Results({ data, onReset }: { data: AnalysisResponse; onReset: () => void }) {
  const findings = [...(data.findings ?? [])].sort((a, b) => SEVERITY[a.severity].rank - SEVERITY[b.severity].rank);
  const urls = data.urls ?? [];
  const auth = data.authentication ?? {};
  const parsed = data.parsed ?? {};
  const counts: Record<Severity, number> = { high: 0, medium: 0, low: 0 };
  findings.forEach((f) => (counts[f.severity] += 1));
  const suspiciousUrls = urls.filter((u) => u.suspicious).length;
  const [filter, setFilter] = useState<Severity | "all">("all");
  const shown = filter === "all" ? findings : findings.filter((f) => f.severity === filter);
  const hops = [...(parsed.received ?? [])].reverse().map(parseHop); // headers are newest-first

  return (
    <div id="results" className="grid scroll-mt-6 gap-5 lg:grid-cols-12">
      <Panel className="lg:col-span-12" title="Threat assessment" icon={<ShieldAlert className="h-4 w-4" aria-hidden />}
        aside={
          <button type="button" onClick={onReset}
            className="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-accent">
            Analyze another email
          </button>
        }>
        <div className="flex flex-col gap-6 md:flex-row md:items-center">
          {typeof data.score === "number" && <ScoreRing score={data.score} />}
          <div className="min-w-0 flex-1 space-y-3">
            {data.classification && (
              <p className="text-2xl font-semibold tracking-tight">{data.classification}</p>
            )}
            {typeof data.score !== "number" && (
              <p className="text-sm text-muted">
                The backend has not returned an overall score yet, so this view shows individual evidence only. No findings does not mean an email is safe.
              </p>
            )}
            {data.summary && <p className="text-sm text-muted">{data.summary}</p>}
            <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
              <div className="min-w-0"><dt className="text-xs uppercase tracking-wider text-muted">Subject</dt><dd className="break-words font-medium">{orDash(parsed.subject)}</dd></div>
              <div className="min-w-0"><dt className="text-xs uppercase tracking-wider text-muted">From</dt><dd className="break-words font-medium">{orDash(parsed.from_address)}</dd></div>
            </dl>
            <div className="flex flex-wrap gap-2 pt-1">
              {(Object.keys(SEVERITY) as Severity[]).map((s) => (
                <Chip key={s} className={SEVERITY[s].chip}>{SEVERITY[s].icon}{counts[s]} {SEVERITY[s].label}</Chip>
              ))}
              <Chip className={suspiciousUrls ? SEVERITY.high.chip : "bg-foreground/10 text-muted ring-foreground/15"}>
                <Link2 className="h-4 w-4" aria-hidden />{suspiciousUrls} of {urls.length} URLs suspicious
              </Chip>
            </div>
          </div>
        </div>
      </Panel>

      <Panel className="lg:col-span-5" title="Authentication" icon={<ShieldCheck className="h-4 w-4" aria-hidden />}>
        <ul className="space-y-3">
          {(["spf", "dkim", "dmarc"] as const).map((k) => {
            const state = auth[k] ?? "unavailable";
            const a = AUTH[state] ?? AUTH.unavailable;
            return (
              <li key={k} className="flex items-center justify-between gap-3 rounded-xl border border-line px-4 py-3">
                <span className="font-mono text-sm font-semibold uppercase">{k}</span>
                <Chip className={a.chip}>{a.icon}{a.label}</Chip>
              </li>
            );
          })}
        </ul>
        <p className="mt-3 text-xs text-muted">Read from the Authentication-Results header in the pasted email. These are not re-verified here.</p>
      </Panel>

      <Panel className="lg:col-span-7" title="Delivery path" icon={<Route className="h-4 w-4" aria-hidden />}
        aside={<span className="text-xs text-muted">Reported by headers, unverified</span>}>
        {hops.length === 0 ? (
          <p className="text-sm text-muted">No Received headers were found, so the route cannot be shown.</p>
        ) : (
          <ol className="relative space-y-4 border-l border-line pl-5">
            {hops.map((h, i) => (
              <li key={i} className="relative">
                <span className="absolute -left-[26px] top-1 h-3 w-3 rounded-full border-2 border-accent bg-panel-solid" aria-hidden />
                <p className="text-xs uppercase tracking-wider text-muted">Hop {i + 1}</p>
                <p className="break-all font-mono text-sm">
                  {h.from ?? "unknown"} <span className="text-muted">→</span> {h.by ?? "unknown"}
                </p>
                {h.when && <p className="text-xs text-muted">{h.when}</p>}
              </li>
            ))}
          </ol>
        )}
      </Panel>

      <Panel className="lg:col-span-12" title={`Findings & evidence (${findings.length})`} icon={<AlertTriangle className="h-4 w-4" aria-hidden />}>
        <div className="mb-4 flex flex-wrap gap-2" role="group" aria-label="Filter findings by severity">
          {(["all", "high", "medium", "low"] as const).map((f) => (
            <button key={f} type="button" onClick={() => setFilter(f)} aria-pressed={filter === f}
              className={`rounded-full border px-3 py-1 text-xs font-semibold capitalize transition focus-visible:outline-2 focus-visible:outline-accent ${filter === f ? "border-transparent bg-foreground text-background" : "border-line hover:bg-foreground/5"}`}>
              {f}
            </button>
          ))}
        </div>
        {shown.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-4 text-sm text-muted">
            {findings.length === 0 ? "No header or URL rules were triggered. This does not prove the email is safe." : "No findings at this severity."}
          </p>
        ) : (
          <ul className="space-y-3">{shown.map((f, i) => <FindingRow key={i} f={f} />)}</ul>
        )}
      </Panel>

      <Panel className="lg:col-span-12" title={`Extracted URLs (${urls.length})`} icon={<Link2 className="h-4 w-4" aria-hidden />}>
        {urls.length === 0 ? (
          <p className="text-sm text-muted">No URLs were extracted. If you copied the email from a web page, links may have been lost. Use the raw source instead.</p>
        ) : (
          <ul className="space-y-3">
            {urls.map((u, i) => (
              <li key={i} className="rounded-xl border border-line p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 space-y-2">
                    <Chip className={u.suspicious ? SEVERITY.high.chip : "bg-emerald-500/15 text-emerald-700 ring-emerald-500/30 dark:text-emerald-300"}>
                      {u.suspicious ? <ShieldAlert className="h-4 w-4" aria-hidden /> : <ShieldCheck className="h-4 w-4" aria-hidden />}
                      {u.suspicious ? "Suspicious" : "No static flags"}
                    </Chip>
                    {/* Shown as plain text on purpose: never a clickable link. */}
                    <p className="break-all font-mono text-sm">{u.url}</p>
                    <p className="text-sm text-muted">{u.reason}</p>
                    {u.evidence && <p className="break-words font-mono text-xs text-muted">{u.evidence}</p>}
                  </div>
                  <CopyButton text={u.url} label="Copy URL" />
                </div>
              </li>
            ))}
          </ul>
        )}
      </Panel>

      <Panel className="lg:col-span-12" title="Parsed email" icon={<FileText className="h-4 w-4" aria-hidden />}>
        <dl className="grid gap-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
          {([
            ["From", parsed.from_address], ["To", parsed.to_address], ["Reply-To", parsed.reply_to],
            ["Return-Path", parsed.return_path], ["Date", parsed.date], ["Message-ID", parsed.message_id],
          ] as const).map(([k, v]) => (
            <div key={k} className="min-w-0 rounded-xl border border-line p-3">
              <dt className="text-xs uppercase tracking-wider text-muted">{k}</dt>
              <dd className={`break-all font-mono text-xs ${v ? "" : "text-muted"}`}>{orDash(v)}</dd>
            </div>
          ))}
        </dl>
        <details className="group mt-4 rounded-xl border border-line">
          <summary className="flex cursor-pointer items-center gap-2 px-4 py-3 text-sm font-medium"><Mail className="h-4 w-4" aria-hidden />Plain text body</summary>
          <pre className="max-h-80 overflow-auto whitespace-pre-wrap break-words border-t border-line p-4 font-mono text-xs">{parsed.plain_text_body?.trim() || "No plain text body. HTML bodies are never rendered here."}</pre>
        </details>
      </Panel>
    </div>
  );
}

function FindingRow({ f }: { f: Finding }) {
  const s = SEVERITY[f.severity] ?? SEVERITY.low;
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="flex flex-wrap items-center gap-2">
        <Chip className={s.chip}>{s.icon}{s.label}</Chip>
        <span className="text-xs uppercase tracking-wider text-muted">{f.category}</span>
      </div>
      <p className="mt-2 text-sm font-medium">{f.reason}</p>
      {f.evidence && (
        <details className="mt-2">
          <summary className="cursor-pointer text-xs font-medium text-accent">Show evidence</summary>
          <pre className="mt-2 overflow-auto whitespace-pre-wrap break-words rounded-lg bg-foreground/5 p-3 font-mono text-xs">{f.evidence}</pre>
        </details>
      )}
    </li>
  );
}
