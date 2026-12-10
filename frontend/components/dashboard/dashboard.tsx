"use client";

import { Eraser, FlaskConical, Loader2, Mail, ScanSearch, ShieldCheck, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { ParticleWave } from "@/components/ui/particle-wave";
import { analyzeEmail, API_URL, checkHealth, MAX_RAW_EMAIL_CHARS, type AnalysisResponse } from "@/lib/api";
import { LEGIT_SAMPLE, PHISHING_SAMPLE } from "@/lib/samples";
import { Panel } from "./primitives";
import { Results } from "./results";

type Backend = "checking" | "online" | "offline";

export function Dashboard() {
  const [raw, setRaw] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AnalysisResponse | null>(null);
  const [backend, setBackend] = useState<Backend>("checking");
  const resultsRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let alive = true;
    checkHealth().then((ok) => alive && setBackend(ok ? "online" : "offline"));
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (result) resultsRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [result]);

  const tooLong = raw.length > MAX_RAW_EMAIL_CHARS;
  const empty = raw.trim().length === 0;

  async function run() {
    if (loading) return;
    if (empty) return setError("Paste a complete raw email first.");
    if (tooLong) return setError(`The email is longer than ${MAX_RAW_EMAIL_CHARS.toLocaleString()} characters.`);
    setLoading(true);
    setError(null);
    try {
      const data = await analyzeEmail(raw);
      setResult(data);
      setBackend("online");
    } catch (e) {
      setResult(null);
      setError(e instanceof Error ? e.message : "Something went wrong.");
      if (e instanceof Error && "kind" in e && e.kind === "offline") setBackend("offline");
    } finally {
      setLoading(false);
    }
  }

  function load(sample: string) {
    setRaw(sample);
    setError(null);
    setResult(null);
  }

  const status = {
    checking: { dot: "bg-amber-400", text: "Checking…" },
    online: { dot: "bg-emerald-500", text: "Online" },
    offline: { dot: "bg-rose-500", text: "Offline" },
  }[backend];

  return (
    <>
      <div className="fixed inset-0 -z-10" aria-hidden>
        <ParticleWave className="opacity-30 dark:opacity-45" />
        <div className="absolute inset-0 bg-gradient-to-b from-background/20 via-background/60 to-background" />
      </div>

      <div className="mx-auto w-full max-w-6xl px-4 py-6 sm:px-6 lg:py-10">
        <nav className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-foreground text-background">
              <ShieldCheck className="h-5 w-5" aria-hidden />
            </span>
            <span className="whitespace-nowrap text-base font-semibold tracking-tight sm:text-lg">Email Forensics</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => { setBackend("checking"); checkHealth().then((ok) => setBackend(ok ? "online" : "offline")); }}
              title={`API: ${API_URL}. Click to re-check`}
              className="inline-flex h-10 items-center gap-2 whitespace-nowrap rounded-full border border-line bg-panel px-3 text-xs font-medium backdrop-blur-md sm:px-4 focus-visible:outline-2 focus-visible:outline-accent"
            >
              <span className={`h-2 w-2 rounded-full ${status.dot} ${backend === "checking" ? "animate-pulse" : ""}`} aria-hidden />
              <span role="status"><span className="hidden sm:inline">Backend </span>{status.text}</span>
            </button>
            <ThemeToggle />
          </div>
        </nav>

        <header className="mx-auto mt-12 max-w-3xl text-center sm:mt-16">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-accent">Local threat analysis</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-6xl">
            Inspect any email.<br className="hidden sm:block" /> See the evidence.
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-base text-muted">
            Paste the complete raw source. Headers, authentication results and links are examined on your machine.
            Nothing is stored and no link is ever opened.
          </p>
        </header>

        <main className="mt-10 space-y-5 sm:mt-12">
          <Panel>
            <form
              onSubmit={(e) => { e.preventDefault(); run(); }}
              className="space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="raw-email" className="flex items-center gap-2 text-sm font-semibold">
                  <Mail className="h-4 w-4" aria-hidden /> Raw email
                </label>
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => load(PHISHING_SAMPLE)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-accent">
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Phishing sample
                  </button>
                  <button type="button" onClick={() => load(LEGIT_SAMPLE)} className="inline-flex items-center gap-1.5 rounded-lg border border-line px-3 py-1.5 text-xs font-medium transition hover:bg-foreground/5 focus-visible:outline-2 focus-visible:outline-accent">
                    <FlaskConical className="h-3.5 w-3.5" aria-hidden /> Legitimate sample
                  </button>
                </div>
              </div>

              <textarea
                id="raw-email"
                value={raw}
                onChange={(e) => setRaw(e.target.value)}
                onKeyDown={(e) => { if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); run(); } }}
                rows={12}
                spellCheck={false}
                aria-describedby="email-help"
                aria-invalid={tooLong}
                placeholder={"Paste the full source here, e.g. in Gmail: ⋮ → Show original → Copy to clipboard"}
                className="w-full resize-y rounded-xl border border-line bg-panel-solid/70 p-4 font-mono text-xs leading-relaxed outline-none transition placeholder:text-muted focus:border-accent focus:ring-2 focus:ring-accent/30 sm:text-sm"
              />

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p id="email-help" className={`text-xs ${tooLong ? "text-rose-500" : "text-muted"}`}>
                  {raw.length.toLocaleString()} / {MAX_RAW_EMAIL_CHARS.toLocaleString()} characters · Ctrl/⌘ + Enter to analyze
                </p>
                <div className="flex gap-2">
                  <button type="button" disabled={loading || raw.length === 0}
                    onClick={() => { setRaw(""); setError(null); setResult(null); }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-line px-4 py-2.5 text-sm font-medium transition hover:bg-foreground/5 disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-accent">
                    <Eraser className="h-4 w-4" aria-hidden /> Clear
                  </button>
                  <button type="submit" disabled={loading || empty || tooLong}
                    className="inline-flex items-center gap-2 rounded-xl bg-foreground px-5 py-2.5 text-sm font-semibold text-background transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent">
                    {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden /> : <ScanSearch className="h-4 w-4" aria-hidden />}
                    {loading ? "Analyzing…" : "Analyze email"}
                  </button>
                </div>
              </div>

              {error && (
                <div role="alert" className="flex gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-700 dark:text-rose-300">
                  <TriangleAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
                  <p className="break-words">{error}</p>
                </div>
              )}
            </form>
          </Panel>

          <div ref={resultsRef} className="scroll-mt-6">
            {result && <Results data={result} onReset={() => { setResult(null); setRaw(""); window.scrollTo({ top: 0, behavior: "smooth" }); }} />}
          </div>
        </main>

        <footer className="mt-12 pb-6 text-center text-xs text-muted">
          Results are indicators, not proof. Verify important emails through a trusted channel.
        </footer>
      </div>
    </>
  );
}
