export type AuthState = "pass" | "fail" | "neutral" | "none" | "unavailable";
export type Severity = "low" | "medium" | "high";

export interface ParsedEmail {
  from_address: string | null;
  to_address: string | null;
  reply_to: string | null;
  return_path: string | null;
  subject: string | null;
  date: string | null;
  message_id: string | null;
  received: string[];
  authentication_results: string[];
  plain_text_body: string | null;
  html_body: string | null;
}

export interface Finding {
  category: string;
  severity: Severity;
  reason: string;
  evidence: string;
}

export interface UrlResult {
  url: string;
  suspicious: boolean;
  reason: string;
  evidence: string;
}

export interface AnalysisResponse {
  status: "completed";
  parsed: Partial<ParsedEmail>;
  findings?: Finding[];
  authentication?: Partial<Record<"spf" | "dkim" | "dmarc", AuthState>>;
  urls?: UrlResult[];
  // Optional: only present once the backend implements scoring (Phase 6).
  score?: number;
  classification?: string;
  summary?: string;
}

export const MAX_RAW_EMAIL_CHARS = 200_000;
export const API_URL = (process.env.NEXT_PUBLIC_API_URL ?? "http://127.0.0.1:8000").replace(/\/$/, "");

export class ApiError extends Error {
  constructor(message: string, readonly kind: "offline" | "timeout" | "client" | "server") {
    super(message);
  }
}

function detailToText(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail)) {
    return detail
      .map((d) => (d && typeof d === "object" && "msg" in d ? String((d as { msg: unknown }).msg) : JSON.stringify(d)))
      .join("; ");
  }
  return "The server rejected the request.";
}

export async function analyzeEmail(rawEmail: string): Promise<AnalysisResponse> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 30_000);
  try {
    const res = await fetch(`${API_URL}/analyze`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ raw_email: rawEmail }),
      signal: controller.signal,
    });
    if (!res.ok) {
      let detail: unknown;
      try {
        detail = (await res.json()).detail;
      } catch {
        /* non-JSON error body */
      }
      if (res.status === 413) throw new ApiError(detailToText(detail) || "The email is too large.", "client");
      if (res.status === 422) throw new ApiError(detailToText(detail), "client");
      throw new ApiError(`The analysis server hit an error (HTTP ${res.status}). Please try again.`, "server");
    }
    return (await res.json()) as AnalysisResponse;
  } catch (err) {
    if (err instanceof ApiError) throw err;
    if (err instanceof DOMException && err.name === "AbortError") {
      throw new ApiError("The analysis took too long and was cancelled. Try again.", "timeout");
    }
    throw new ApiError(
      `Cannot reach the backend at ${API_URL}. Start it with "uvicorn app.main:app --port 8000" and open this page at http://localhost:3000.`,
      "offline",
    );
  } finally {
    clearTimeout(timer);
  }
}

export async function checkHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${API_URL}/health`, { cache: "no-store" });
    return res.ok;
  } catch {
    return false;
  }
}
