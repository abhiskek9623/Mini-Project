"""Hybrid NLP analyzer combining rule-based phrase checks with a local ML model."""

from __future__ import annotations

import logging
import re
from dataclasses import dataclass
from html.parser import HTMLParser
from pathlib import Path
from typing import Any, Literal

import joblib


logger = logging.getLogger(__name__)

DEFAULT_MODEL_PATH = Path(__file__).resolve().parents[1] / "ml" / "model.joblib"

MLPrediction = Literal["legitimate", "phishing", "unavailable"]


class _HTMLTextExtractor(HTMLParser):
    """Extract visible text from HTML while ignoring script and style blocks."""

    def __init__(self) -> None:
        super().__init__(convert_charrefs=True)
        self._parts: list[str] = []
        self._skip_depth = 0

    def handle_starttag(self, tag: str, attrs: list[tuple[str, str | None]]) -> None:
        if tag.lower() in {"script", "style"}:
            self._skip_depth += 1

    def handle_endtag(self, tag: str) -> None:
        if tag.lower() in {"script", "style"} and self._skip_depth > 0:
            self._skip_depth -= 1
        elif tag.lower() in {"p", "div", "br", "li", "tr", "h1", "h2", "h3", "h4"}:
            self._parts.append("\n")

    def handle_data(self, data: str) -> None:
        if self._skip_depth == 0 and data.strip():
            self._parts.append(data.strip())

    def text(self) -> str:
        joined = " ".join(self._parts)
        lines = [re.sub(r"[ \t]+", " ", line).strip() for line in joined.splitlines()]
        return "\n".join(line for line in lines if line)


@dataclass(frozen=True)
class NLPRule:
    """Definition for a transparent rule-based content indicator."""

    rule_id: str
    label: str
    severity: Literal["low", "medium", "high"]
    reason: str
    patterns: tuple[re.Pattern[str], ...]


NLP_RULES: tuple[NLPRule, ...] = (
    NLPRule(
        rule_id="urgency",
        label="Urgency and Time Pressure",
        severity="medium",
        reason=(
            "Contains urgency or deadline pressure commonly used to rush decisions; "
            "this is an indicator to review rather than proof of phishing."
        ),
        patterns=(
            re.compile(
                r"\b(?:urgent(?:ly)?|immediately|action required|act now|respond now|"
                r"final notice|before midnight|right away|asap|time[- ]sensitive)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\bwithin\s+(?:\d+|one|two|three|24|48)\s+(?:minutes?|hours?)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\b(?:expires?|closing|deadline)\s+(?:today|soon|tonight|at\s+\d+)\b",
                re.IGNORECASE,
            ),
        ),
    ),
    NLPRule(
        rule_id="account_threat",
        label="Account Threat or Suspension",
        severity="medium",
        reason=(
            "References account suspension, closure, or unauthorized access, which is a "
            "frequent social-engineering tactic; verify through an official channel."
        ),
        patterns=(
            re.compile(
                r"\baccount\s+(?:will\s+be\s+|was\s+|has\s+been\s+|is\s+)?"
                r"(?:suspended|closed|locked|terminated|deactivated|disabled|restricted)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\b(?:account\s+closure|lose\s+access|prevent\s+(?:an?\s+)?suspension|"
                r"unauthorized\s+access|unusual\s+activity|suspicious\s+sign[- ]?in|"
                r"service\s+will\s+be\s+terminated)\b",
                re.IGNORECASE,
            ),
        ),
    ),
    NLPRule(
        rule_id="call_to_action",
        label="Link or Login Call-to-Action",
        severity="medium",
        reason=(
            "Urges the reader to click a link or log in to verify an account, a common "
            "phishing lure; open the destination through a known bookmark instead."
        ),
        patterns=(
            re.compile(
                r"\b(?:click|tap|follow|open|visit)\s+(?:here|the\s+link|this\s+link|below|the\s+button)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\b(?:log\s*in|sign\s*in)\s+(?:now|here|immediately|below)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\b(?:verify|confirm|validate|update|unlock|restore|reactivate)\s+"
                r"(?:your\s+|the\s+)?(?:account|identity|email|profile|details|information|billing)\b",
                re.IGNORECASE,
            ),
        ),
    ),
    NLPRule(
        rule_id="credential_request",
        label="Credential or OTP Request",
        severity="high",
        reason=(
            "Appears to ask for passwords, one-time codes, or login credentials; "
            "legitimate services rarely ask for secrets via email."
        ),
        patterns=(
            re.compile(
                r"\b(?:verify|confirm|enter|send|provide|reply\s+with|email|disclose|"
                r"validate|submit|update)\b[^.!?\n]{0,45}\b(?:password|passcode|otp|"
                r"one[- ]time\s+(?:code|passcode)|verification\s+code|pin|credentials?|"
                r"login\s+details?|security\s+questions?)\b",
                re.IGNORECASE,
            ),
            re.compile(
                r"\b(?:password\s+confirmation|reset\s+code|banking\s+credentials?|"
                r"username\s+and\s+password)\b",
                re.IGNORECASE,
            ),
        ),
    ),
    NLPRule(
        rule_id="payment_pressure",
        label="Payment or Invoice Pressure",
        severity="high",
        reason=(
            "Contains urgent payment, banking, or gift-card language often seen in "
            "payment fraud; confirm requests independently."
        ),
        patterns=(
            re.compile(
                r"\b(?:overdue\s+invoice|invoice\s+overdue|invoice\s+penalty|"
                r"payment\s+(?:required|pending|overdue)|wire\s+payment|"
                r"transfer\s+funds|gift\s+cards?|payroll\s+deposit\s+failed|"
                r"bank\s+details?|credit\s+card(?:\s+number)?|tax\s+refund)\b",
                re.IGNORECASE,
            ),
        ),
    ),
    NLPRule(
        rule_id="sensitive_info",
        label="Sensitive Information Request",
        severity="high",
        reason=(
            "Requests sensitive personal or identity details, which warrants "
            "careful out-of-band verification before responding."
        ),
        patterns=(
            re.compile(
                r"\b(?:social\s+security|ssn|full\s+account\s+number|"
                r"disclose\s+sensitive|personal\s+information|identity\s+check|"
                r"confirm\s+your\s+identity)\b",
                re.IGNORECASE,
            ),
        ),
    ),
)


def load_nlp_model(model_path: Path = DEFAULT_MODEL_PATH) -> Any | None:
    """Load the saved TF-IDF + Logistic Regression pipeline once without raising."""
    if not model_path.exists():
        logger.warning("NLP model artifact not found at %s; ML prediction unavailable.", model_path)
        return None

    try:
        return joblib.load(model_path)
    except Exception as exc:  # pragma: no cover - defensive fallback for corrupt artifacts
        logger.warning("Failed to load NLP model artifact (%s); ML prediction unavailable.", type(exc).__name__)
        return None


def _strip_html(html_text: str) -> str:
    extractor = _HTMLTextExtractor()
    extractor.feed(html_text)
    extractor.close()
    return extractor.text()


def extract_readable_text(parsed_email: dict[str, object]) -> tuple[str, str, str]:
    """Return normalized (subject, body, combined_text) from a parsed email."""
    raw_subject = parsed_email.get("subject")
    subject = raw_subject.strip() if isinstance(raw_subject, str) and raw_subject.strip() else ""

    raw_plain = parsed_email.get("plain_text_body")
    raw_html = parsed_email.get("html_body")

    body = ""
    if isinstance(raw_plain, str) and raw_plain.strip():
        body = raw_plain.strip()
        # Handle malformed messages where HTML markup was placed in plain_text_body
        if re.search(r"<(?:html|body|p|div|a|table)\b", body, re.IGNORECASE):
            stripped = _strip_html(body)
            if stripped:
                body = stripped
    elif isinstance(raw_html, str) and raw_html.strip():
        body = _strip_html(raw_html)

    segments = [segment for segment in (subject, body) if segment]
    combined = "\n".join(segments)
    return subject, body, combined


def _split_sentences(text: str) -> list[str]:
    sentences: list[str] = []
    for raw_line in text.splitlines():
        line = raw_line.strip()
        if not line:
            continue
        for part in re.split(r"(?<=[.!?])\s+", line):
            cleaned = part.strip()
            if cleaned:
                sentences.append(cleaned)
    return sentences


def _run_ml_prediction(
    text: str,
    model: Any | None,
) -> tuple[MLPrediction, float | None, float | None]:
    """Run the loaded scikit-learn pipeline and return prediction + probabilities."""
    if model is None or not text.strip():
        return "unavailable", None, None

    try:
        raw_pred = str(model.predict([text])[0]).strip().lower()
    except Exception as exc:  # pragma: no cover - defensive fallback
        logger.warning("NLP model prediction failed (%s).", type(exc).__name__)
        return "unavailable", None, None

    prediction: MLPrediction = (
        raw_pred if raw_pred in {"legitimate", "phishing"} else "unavailable"  # type: ignore[assignment]
    )
    if prediction == "unavailable":
        return "unavailable", None, None

    confidence: float | None = None
    phishing_probability: float | None = None
    if hasattr(model, "predict_proba") and hasattr(model, "classes_"):
        try:
            probs = model.predict_proba([text])[0]
            classes = [str(label).strip().lower() for label in model.classes_]
            class_probs = {label: float(prob) for label, prob in zip(classes, probs)}
            if prediction in class_probs:
                confidence = round(class_probs[prediction], 4)
            if "phishing" in class_probs:
                phishing_probability = round(class_probs["phishing"], 4)
        except Exception:
            confidence = None
            phishing_probability = None

    return prediction, confidence, phishing_probability


def analyze_content(
    parsed_email: dict[str, object],
    model: Any | None = None,
) -> tuple[dict[str, object], list[dict[str, str]], list[str]]:
    """Run rule-based phrase checks and local ML classification on email content."""
    subject, body, combined_text = extract_readable_text(parsed_email)

    # Use body for ML when available (matches training corpus format), falling back to subject
    ml_input = body or subject
    ml_prediction, ml_confidence, ml_phishing_probability = _run_ml_prediction(ml_input, model)

    suspicious_phrases: list[dict[str, str]] = []
    findings: list[dict[str, str]] = []
    matched_rule_ids: list[str] = []
    seen_matches: set[tuple[str, str]] = set()

    if combined_text:
        for sentence in _split_sentences(combined_text):
            for rule in NLP_RULES:
                if any(pattern.search(sentence) for pattern in rule.patterns):
                    dedup_key = (rule.rule_id, sentence.casefold())
                    if dedup_key in seen_matches:
                        continue
                    seen_matches.add(dedup_key)

                    if rule.rule_id not in matched_rule_ids:
                        matched_rule_ids.append(rule.rule_id)

                    suspicious_phrases.append({
                        "phrase": sentence,
                        "category": rule.label,
                        "reason": rule.reason,
                    })
                    findings.append({
                        "category": "Content Analysis",
                        "severity": rule.severity,
                        "reason": f"{rule.label}: {rule.reason}",
                        "evidence": sentence,
                    })

    content_analysis: dict[str, object] = {
        "ml_prediction": ml_prediction,
        "ml_confidence": ml_confidence,
        "ml_phishing_probability": ml_phishing_probability,
        "suspicious_phrases": suspicious_phrases,
    }
    return content_analysis, findings, matched_rule_ids
