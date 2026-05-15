from __future__ import annotations

import hashlib
import re
from datetime import date, datetime
from typing import Any, Dict, List, Optional, Tuple

from models.schemas import ConfidenceLabel, EventType, MedicalEvent, PatientSummary

_EVENT_TYPE_ALIASES = {
    "diagnosis": EventType.history,
    "medication": EventType.treatment,
    "vaccination": EventType.recommendations,
    "surgery": EventType.treatment,
    "lab": EventType.diagnostic,
    "allergy": EventType.history,
    "visit": EventType.history,
    "condition": EventType.history,
    "procedure": EventType.treatment,
    "other": EventType.history,
    "history": EventType.history,
    "physical_exam": EventType.physical_exam,
    "vitals": EventType.vitals,
    "diagnostic": EventType.diagnostic,
    "treatment": EventType.treatment,
    "recommendations": EventType.recommendations,
}

_DATE_FORMATS = [
    "%Y-%m-%d",
    "%m/%d/%Y",
    "%m/%d/%y",
    "%d/%m/%Y",
    "%b %d, %Y",
    "%B %d, %Y",
    "%b %Y",
    "%B %Y",
    "%Y",
]


def parse_date(raw: Any) -> Optional[date]:
    if raw is None:
        return None

    text = str(raw).strip()
    if not text:
        return None

    iso_candidate = text.replace("/", "-")
    try:
        return datetime.fromisoformat(iso_candidate).date()
    except ValueError:
        pass

    for fmt in _DATE_FORMATS:
        try:
            parsed = datetime.strptime(text, fmt)
            if fmt in {"%b %Y", "%B %Y"}:
                return date(parsed.year, parsed.month, 1)
            if fmt == "%Y":
                return date(parsed.year, 1, 1)
            return parsed.date()
        except ValueError:
            continue

    compact_match = re.match(r"^(\d{4})(\d{2})(\d{2})$", text)
    if compact_match:
        year, month, day = compact_match.groups()
        try:
            return date(int(year), int(month), int(day))
        except ValueError:
            return None

    return None


def confidence_label(score: float, ai_inferred: bool) -> ConfidenceLabel:
    if ai_inferred:
        return ConfidenceLabel.inferred
    if score >= 0.8:
        return ConfidenceLabel.high
    if score >= 0.55:
        return ConfidenceLabel.medium
    return ConfidenceLabel.low


def _safe_event_type(raw: Any) -> EventType:
    value = str(raw or "other").strip().lower()
    return _EVENT_TYPE_ALIASES.get(value, EventType.history)


def _stable_event_id(*parts: str) -> str:
    basis = "|".join(parts)
    return hashlib.md5(basis.encode("utf-8")).hexdigest()[:12]


def _coerce_event(raw: Any) -> Dict[str, Any]:
    if isinstance(raw, dict):
        return raw
    if hasattr(raw, "model_dump"):
        dumped = raw.model_dump()
        if isinstance(dumped, dict):
            return dumped
    if hasattr(raw, "dict"):
        dumped = raw.dict()
        if isinstance(dumped, dict):
            return dumped
    if hasattr(raw, "__dict__") and isinstance(raw.__dict__, dict):
        return dict(raw.__dict__)
    return {}


def _parse_confidence(raw_value: Any) -> float:
    if raw_value is None:
        return 0.45
    if isinstance(raw_value, (int, float)):
        return float(raw_value)

    text = str(raw_value).strip().lower()
    if not text:
        return 0.45

    if text.endswith("%"):
        try:
            return float(text[:-1]) / 100.0
        except ValueError:
            return 0.45

    keyword_map = {
        "high": 0.9,
        "medium": 0.65,
        "low": 0.35,
        "inferred": 0.5,
    }
    for key, mapped in keyword_map.items():
        if key in text:
            return mapped

    try:
        return float(text)
    except ValueError:
        return 0.45


def _normalize_summary(summary: str, source_snippet: str) -> str:
    cleaned_summary = re.sub(r"\s+", " ", summary).strip(" .;")
    cleaned_snippet = re.sub(r"\s+", " ", source_snippet).strip(" .;")

    if not cleaned_summary:
        cleaned_summary = cleaned_snippet

    summary_lower = cleaned_summary.lower()
    snippet_lower = cleaned_snippet.lower()
    too_similar = summary_lower == snippet_lower or summary_lower in snippet_lower or len(cleaned_summary) > 140

    if too_similar:
        candidate = cleaned_snippet
        if ":" in candidate:
            candidate = candidate.split(":", 1)[1].strip()
        candidate = re.split(r"[.;]", candidate)[0].strip(" .;")
        words = candidate.split()
        cleaned_summary = " ".join(words[:12]) if words else cleaned_summary

    return cleaned_summary[:160]


def normalize_events(raw_events: List[Dict[str, Any]]) -> Tuple[List[MedicalEvent], List[str]]:
    normalized: List[MedicalEvent] = []
    warnings: List[str] = []

    for idx, raw_item in enumerate(raw_events):
        try:
            raw = _coerce_event(raw_item)
            if not raw:
                warnings.append(f"Skipped malformed event at index {idx}: not a parseable object")
                continue

            title = str(raw.get("title") or "Untitled medical event").strip()
            summary = str(raw.get("summary") or "No summary provided.").strip()
            if len(title) < 3 or len(summary) < 3:
                warnings.append(f"Skipped malformed event at index {idx}: missing title or summary")
                continue

            parsed_date = parse_date(raw.get("date"))
            display_date = parsed_date.isoformat() if parsed_date else "Unknown Date"
            score = _parse_confidence(raw.get("confidence_score"))
            score = min(max(score, 0.0), 1.0)
            inferred = bool(raw.get("ai_inferred", False) or parsed_date is None)

            event_type = _safe_event_type(raw.get("event_type"))
            source_snippet = str(raw.get("source_snippet") or "Snippet unavailable from transcript.").strip()
            normalized_summary = _normalize_summary(summary, source_snippet)

            normalized.append(
                MedicalEvent(
                    id=str(raw.get("id") or _stable_event_id(title, display_date, event_type.value)),
                    date=parsed_date,
                    display_date=display_date,
                    event_type=event_type,
                    title=title[:140],
                    summary=normalized_summary,
                    confidence_score=score,
                    confidence_label=confidence_label(score, inferred),
                    source_snippet=source_snippet[:600],
                )
            )
        except Exception as exc:
            warnings.append(f"Skipped malformed event at index {idx}: {exc}")

    normalized.sort(
        key=lambda event: (event.date is None, -(event.date.toordinal() if event.date else 0), event.title.lower())
    )
    return normalized, warnings


def normalize_summary(raw_summary: Dict[str, Any] | None) -> PatientSummary:
    summary = raw_summary or {}

    def to_list(key: str, aliases: List[str] | None = None) -> List[str]:
        candidates = [key, *(aliases or [])]
        value = None
        for candidate in candidates:
            if candidate in summary:
                value = summary.get(candidate)
                break

        if not isinstance(value, list):
            return []
        cleaned = [str(item).strip() for item in value if str(item).strip()]
        return list(dict.fromkeys(cleaned))[:8]

    return PatientSummary(
        chronic_conditions=to_list("chronic_conditions", ["problem_list"]),
        active_medications=to_list("active_medications", ["medication_history"]),
        major_alerts=to_list("major_alerts", ["allergy_history"]),
        recurring_issues=to_list("recurring_issues", ["surgical_history", "vaccine_history"]),
    )
