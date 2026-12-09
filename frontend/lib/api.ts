export type AuthenticationStatus =
  | "pass"
  | "fail"
  | "neutral"
  | "none"
  | "unavailable";

export type Severity = "low" | "medium" | "high";

export type Classification =
  | "Low Risk"
  | "Suspicious"
  | "Likely Phishing"
  | "Insufficient Evidence";

export interface AnalyzeRequest {
  raw_email: string;
}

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

export interface Authentication {
  spf: AuthenticationStatus;
  dkim: AuthenticationStatus;
  dmarc: AuthenticationStatus;
}

export interface URLResult {
  url: string;
  suspicious: boolean;
  reason: string;
  evidence: string;
}

export interface SuspiciousPhrase {
  phrase: string;
  category: string;
  reason: string;
}

export interface ContentAnalysis {
  ml_prediction: "legitimate" | "phishing" | "unavailable";
  ml_confidence?: number | null;
  ml_phishing_probability?: number | null;
  suspicious_phrases: SuspiciousPhrase[];
}

export interface ScoreBreakdown {
  header_and_sender: number;
  url_indicators: number;
  rule_based_content: number;
  ml_prediction: number;
  corroboration: number;
}

export interface AnalyzeResponse {
  status: "completed";
  parsed: ParsedEmail;
  findings: Finding[];
  authentication: Authentication;
  urls: URLResult[];
  // Optional scoring / NLP fields: rendered only when supplied by the backend
  score?: number | null;
  classification?: Classification;
  summary?: string;
  reasons?: string[];
  score_breakdown?: ScoreBreakdown;
  content_analysis?: ContentAnalysis;
}

export const MAX_RAW_EMAIL_CHARS = 200_000;
const DEFAULT_TIMEOUT_MS = 15_000;

export class ApiError extends Error {
  statusCode?: number;
  kind: "offline" | "timeout" | "validation" | "payload_too_large" | "server" | "unknown";

  constructor(
    message: string,
    kind: ApiError["kind"] = "unknown",
    statusCode?: number
  ) {
    super(message);
    this.name = "ApiError";
    this.kind = kind;
    this.statusCode = statusCode;
  }
}

export function getApiBaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_API_URL?.replace(/\/+$/, "") ||
    "http://127.0.0.1:8000"
  );
}

function formatFastApiDetail(detail: unknown): string | null {
  if (typeof detail === "string" && detail.trim()) {
    return detail.trim();
  }
  if (Array.isArray(detail)) {
    const messages = detail
      .map((item) => {
        if (typeof item === "string") return item;
        if (item && typeof item === "object" && "msg" in item) {
          const msg = String((item as { msg: unknown }).msg ?? "").trim();
          const loc = Array.isArray((item as { loc?: unknown[] }).loc)
            ? (item as { loc: unknown[] }).loc.join(".")
            : "";
          return loc ? `${loc}: ${msg}` : msg;
        }
        return "";
      })
      .filter(Boolean);
    if (messages.length > 0) {
      return messages.join("; ");
    }
  }
  return null;
}

export async function analyzeEmail(
  rawEmail: string,
  options?: { signal?: AbortSignal; timeoutMs?: number }
): Promise<AnalyzeResponse> {
  const baseUrl = getApiBaseUrl();
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (options?.signal) {
    if (options.signal.aborted) {
      controller.abort();
    } else {
      options.signal.addEventListener("abort", onExternalAbort, { once: true });
    }
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  let response: Response;
  try {
    response = await fetch(`${baseUrl}/analyze`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ raw_email: rawEmail } satisfies AnalyzeRequest),
      signal: controller.signal,
    });
  } catch (err) {
    if (timedOut) {
      throw new ApiError(
        `Analysis request timed out after ${Math.round(timeoutMs / 1000)} seconds. Your pasted email is still in the editor so you can retry.`,
        "timeout"
      );
    }
    if (err instanceof DOMException && err.name === "AbortError") {
      throw err;
    }
    throw new ApiError(
      `Cannot reach the local analysis backend at ${baseUrl}. Confirm FastAPI is running and retry.`,
      "offline"
    );
  } finally {
    clearTimeout(timer);
    options?.signal?.removeEventListener("abort", onExternalAbort);
  }

  if (!response.ok) {
    let parsedDetail: string | null = null;
    try {
      const payload = (await response.json()) as { detail?: unknown };
      parsedDetail = formatFastApiDetail(payload.detail);
    } catch {
      parsedDetail = null;
    }

    if (response.status === 413) {
      throw new ApiError(
        parsedDetail ||
          `Email exceeds the ${MAX_RAW_EMAIL_CHARS.toLocaleString()} character limit.`,
        "payload_too_large",
        413
      );
    }
    if (response.status === 422) {
      throw new ApiError(
        parsedDetail || "The backend rejected the request format (HTTP 422).",
        "validation",
        422
      );
    }
    if (response.status >= 500) {
      throw new ApiError(
        parsedDetail ||
          `Backend analysis error (HTTP ${response.status}). Your pasted email is preserved so you can retry.`,
        "server",
        response.status
      );
    }

    throw new ApiError(
      parsedDetail || `Unexpected backend response (HTTP ${response.status}).`,
      "unknown",
      response.status
    );
  }

  const data = (await response.json()) as Partial<AnalyzeResponse>;
  if (
    !data ||
    typeof data !== "object" ||
    !data.parsed ||
    !data.authentication ||
    !Array.isArray(data.findings) ||
    !Array.isArray(data.urls)
  ) {
    throw new ApiError(
      "Backend returned an incomplete response shape. Please verify the API version.",
      "server",
      response.status
    );
  }

  return data as AnalyzeResponse;
}
