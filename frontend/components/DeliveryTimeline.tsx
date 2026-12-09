"use client";

interface DeliveryTimelineProps {
  receivedHeaders: string[];
}

interface ParsedHop {
  step: number;
  fromNode: string | null;
  byNode: string | null;
  timestamp: string | null;
  raw: string;
}

function parseHop(rawHeader: string, step: number): ParsedHop {
  const normalized = rawHeader.replace(/\s+/g, " ").trim();
  const fromMatch = normalized.match(/\bfrom\s+([^\s;()]+(?:\s*\([^)]*\))?)/i);
  const byMatch = normalized.match(/\bby\s+([^\s;()]+)/i);
  const semiIndex = normalized.lastIndexOf(";");
  const timestamp =
    semiIndex !== -1 && semiIndex < normalized.length - 1
      ? normalized.slice(semiIndex + 1).trim()
      : null;

  return {
    step,
    fromNode: fromMatch ? fromMatch[1].trim() : null,
    byNode: byMatch ? byMatch[1].trim() : null,
    timestamp,
    raw: rawHeader,
  };
}

export function DeliveryTimeline({ receivedHeaders }: DeliveryTimelineProps) {
  // Received headers are prepended newest-first; reverse for sender -> recipient order
  const chronologicalHops = [...receivedHeaders]
    .reverse()
    .map((raw, index) => parseHop(raw, index + 1));

  return (
    <section
      aria-label="Header-Reported Delivery Path Timeline"
      className="desk-reveal rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
    >
      <div className="flex flex-col gap-1 border-b border-[var(--desk-border)] pb-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-base font-semibold tracking-tight text-[var(--desk-ink)]">
            Delivery Path Timeline
          </h2>
          <p className="mt-0.5 text-xs text-[var(--desk-ink-muted)]">
            Reconstructed from <code className="font-mono">Received</code>{" "}
            headers in chronological order (Sender &rarr; Recipient).
          </p>
        </div>
        <span className="self-start rounded-md border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-2.5 py-1 text-xs font-medium text-[var(--desk-ink-muted)]">
          Header-Reported &middot; Unverified
        </span>
      </div>

      {chronologicalHops.length === 0 ? (
        <p className="mt-4 rounded-lg border border-dashed border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3 text-sm text-[var(--desk-ink-muted)]">
          No <code className="font-mono">Received</code> headers were found in
          the pasted input. Routing path cannot be reconstructed.
        </p>
      ) : (
        <ol className="mt-5 space-y-4">
          {chronologicalHops.map((hop, idx) => {
            const isFirst = idx === 0;
            const isLast = idx === chronologicalHops.length - 1;
            const roleLabel = isFirst
              ? "Earliest reported hop"
              : isLast
              ? "Final reported hop"
              : "Intermediate relay";

            return (
              <li
                key={`${hop.step}-${hop.raw.slice(0, 32)}`}
                className="relative flex gap-3.5 sm:gap-4"
              >
                <div className="flex flex-col items-center">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] font-mono text-xs font-semibold text-[var(--desk-ink)]">
                    {hop.step}
                  </span>
                  {!isLast ? (
                    <span
                      aria-hidden="true"
                      className="mt-1 w-px flex-1 bg-[var(--desk-border)]"
                    />
                  ) : null}
                </div>

                <div className="min-w-0 flex-1 pb-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs font-semibold uppercase tracking-wide text-[var(--desk-ink-muted)]">
                      {roleLabel}
                    </span>
                    {hop.timestamp ? (
                      <span className="font-mono text-xs text-[var(--desk-ink-muted)]">
                        &middot; {hop.timestamp}
                      </span>
                    ) : null}
                  </div>

                  {(hop.fromNode || hop.byNode) ? (
                    <p className="mt-1 break-all font-mono text-xs text-[var(--desk-ink)]">
                      {hop.fromNode ? `from ${hop.fromNode}` : "origin unspecified"}
                      {hop.byNode ? `  ->  by ${hop.byNode}` : ""}
                    </p>
                  ) : null}

                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap break-all rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-2 font-mono text-[11px] leading-relaxed text-[var(--desk-ink-muted)]">
                    {hop.raw}
                  </pre>
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </section>
  );
}
