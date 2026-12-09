"use client";

import type { FormEvent, KeyboardEvent } from "react";
import { MAX_RAW_EMAIL_CHARS } from "@/lib/api";

export const SAMPLE_ORDINARY_EMAIL = [
  "From: Maya Patel <maya@example.com>",
  "To: Engineering Team <team@example.org>",
  "Subject: Quarterly architecture review agenda",
  "Date: Mon, 08 Dec 2026 09:30:00 +0000",
  "Message-ID: <agenda-20261208@example.com>",
  "Received: from mx.example.org (mx.example.org [198.51.100.24]) by mail.example.org with ESMTPS; Mon, 08 Dec 2026 09:30:05 +0000",
  "Received: from smtp.example.com (smtp.example.com [192.0.2.10]) by mx.example.org with ESMTPS; Mon, 08 Dec 2026 09:30:02 +0000",
  "Authentication-Results: mx.example.org; spf=pass smtp.mailfrom=example.com; dkim=pass header.d=example.com; dmarc=pass",
  "",
  "Hello team,",
  "",
  "The quarterly architecture meeting is scheduled for Thursday at 10 AM.",
  "Please review the agenda before the call: https://example.com/agenda",
].join("\n");

export const SAMPLE_SUSPICIOUS_EMAIL = [
  "From: Security Desk <alerts@example.com>",
  "To: Account Holder <user@example.net>",
  "Reply-To: Verification Team <verify@external-support.example.org>",
  "Return-Path: <bounce@relay.example.net>",
  "Subject: Urgent: Account suspended within 2 hours",
  "Date: Mon, 08 Dec 2026 10:15:00 +0000",
  "Message-ID: <notice-9912@example.net>",
  "Received: from mx.example.net (mx.example.net [198.51.100.42]) by inbox.example.net with ESMTP; Mon, 08 Dec 2026 10:15:08 +0000",
  "Received: from unknown-relay.example.org ([203.0.113.55]) by mx.example.net with SMTP; Mon, 08 Dec 2026 10:15:03 +0000",
  "Authentication-Results: mx.example.net; spf=fail smtp.mailfrom=relay.example.net; dkim=pass header.d=example.com; dmarc=fail",
  "MIME-Version: 1.0",
  "Content-Type: text/html; charset=utf-8",
  "",
  "<p>Urgent: your account will be suspended within 2 hours due to unusual activity.</p>",
  "<p>Verify your password and one-time code immediately to restore access:</p>",
  '<p><a href="http://203.0.113.10/login">https://example.com/account</a></p>',
].join("\n");

interface EmailInputProps {
  rawEmail: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  onClear: () => void;
  isLoading: boolean;
  validationError: string | null;
}

export function EmailInput({
  rawEmail,
  onChange,
  onSubmit,
  onClear,
  isLoading,
  validationError,
}: EmailInputProps) {
  const charCount = rawEmail.length;
  const isOversized = charCount > MAX_RAW_EMAIL_CHARS;

  function handleFormSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onSubmit();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      if (!isLoading) {
        onSubmit();
      }
    }
  }

  return (
    <section
      aria-label="Raw Email Evidence Input"
      className="rounded-xl border border-[var(--desk-border)] bg-[var(--desk-surface)] p-5 shadow-xs sm:p-7"
    >
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <label
            htmlFor="raw-email"
            className="block text-sm font-semibold tracking-tight text-[var(--desk-ink)]"
          >
            Raw Email Source (Headers + Body)
          </label>
          <p className="mt-1 text-xs text-[var(--desk-ink-muted)]">
            Paste complete raw RFC 822 / MIME source. Processed locally in
            memory; never stored in browser storage.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onChange(SAMPLE_ORDINARY_EMAIL)}
            className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--desk-ink)] transition-colors hover:bg-zinc-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-700/60"
          >
            Load Ordinary Sample
          </button>
          <button
            type="button"
            disabled={isLoading}
            onClick={() => onChange(SAMPLE_SUSPICIOUS_EMAIL)}
            className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-3 py-1.5 text-xs font-medium text-[var(--desk-ink)] transition-colors hover:bg-zinc-200/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-50 dark:hover:bg-zinc-700/60"
          >
            Load Suspicious Sample
          </button>
        </div>
      </div>

      <form onSubmit={handleFormSubmit} className="flex flex-col gap-3.5" noValidate>
        <textarea
          id="raw-email"
          name="raw-email"
          rows={11}
          value={rawEmail}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isLoading}
          spellCheck={false}
          placeholder="From: sender@example.com&#10;Subject: Example&#10;Authentication-Results: ...&#10;&#10;Paste full raw email here..."
          aria-invalid={Boolean(validationError) || isOversized}
          aria-describedby="email-char-counter email-validation-error"
          className="w-full resize-y rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface-muted)] px-4 py-3 font-mono text-xs leading-relaxed text-[var(--desk-ink)] placeholder:text-[var(--desk-ink-muted)] focus:border-blue-600 focus:bg-[var(--desk-surface)] focus:outline-none focus:ring-2 focus:ring-blue-600/20 disabled:cursor-not-allowed disabled:opacity-60"
        />

        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <span
            id="email-char-counter"
            className={`font-mono ${
              isOversized
                ? "font-semibold text-red-700 dark:text-red-400"
                : "text-[var(--desk-ink-muted)]"
            }`}
          >
            {charCount.toLocaleString()} / {MAX_RAW_EMAIL_CHARS.toLocaleString()}{" "}
            characters
            {isOversized ? " (exceeds maximum limit)" : ""}
          </span>
          <span className="text-[var(--desk-ink-muted)]">
            Shortcut: <kbd className="rounded border border-[var(--desk-border)] px-1.5 py-0.5 font-mono text-[11px]">Ctrl</kbd> / <kbd className="rounded border border-[var(--desk-border)] px-1.5 py-0.5 font-mono text-[11px]">Cmd</kbd> + <kbd className="rounded border border-[var(--desk-border)] px-1.5 py-0.5 font-mono text-[11px]">Enter</kbd>
          </span>
        </div>

        {validationError ? (
          <p
            id="email-validation-error"
            role="alert"
            className="rounded-lg border border-red-300 bg-red-50 px-3.5 py-2.5 text-sm font-medium text-red-900 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200"
          >
            {validationError}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center gap-3 pt-1">
          <button
            type="submit"
            disabled={isLoading}
            className="inline-flex items-center gap-2 rounded-lg bg-zinc-900 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-zinc-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-60 dark:bg-zinc-100 dark:text-zinc-950 dark:hover:bg-zinc-300"
          >
            {isLoading ? (
              <>
                <span
                  aria-hidden="true"
                  className="inline-block h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent"
                />
                Examining Email...
              </>
            ) : (
              "Analyze Email"
            )}
          </button>

          <button
            type="button"
            disabled={isLoading || !rawEmail}
            onClick={onClear}
            className="rounded-lg border border-[var(--desk-border)] bg-[var(--desk-surface)] px-4 py-2.5 text-sm font-medium text-[var(--desk-ink)] transition-colors hover:bg-[var(--desk-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-45"
          >
            Clear
          </button>
        </div>
      </form>
    </section>
  );
}
