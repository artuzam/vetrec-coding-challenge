from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path
from typing import Any, Dict, List

from dotenv import load_dotenv

load_dotenv(Path(__file__).resolve().parents[1] / ".env")


@dataclass
class ExtractionResult:
    events: List[Dict[str, Any]]
    patient_summary: Dict[str, Any]
    warnings: List[str]


class BamlMedicalExtractor:
    def __init__(self) -> None:
        self._baml_client = None
        try:
            from baml_client.async_client import b  # type: ignore

            self._baml_client = b
        except Exception:
            self._baml_client = None

    async def extract(self, transcript: str, model: str = "gpt-4.1") -> ExtractionResult:
        if self._baml_client is not None:
            try:
                result = await self._baml_client.ExtractVetMedicalTimeline(
                    transcript=transcript,
                    model=model,
                )
                payload = self._to_dict(result)
                return ExtractionResult(
                    events=payload.get("events", []),
                    patient_summary=payload.get("patient_summary", {}),
                    warnings=[],
                )
            except Exception as exc:
                fallback = self._heuristic_extract(transcript)
                fallback.warnings.append(f"BAML extraction failed, used heuristic fallback: {exc}")
                return fallback

        fallback = self._heuristic_extract(transcript)
        fallback.warnings.append(
            "BAML client not generated. Run `.venv/bin/baml-cli generate --from backend/baml_src` from the repo root to enable full extraction."
        )
        return fallback

    @staticmethod
    def _to_dict(result: Any) -> Dict[str, Any]:
        if isinstance(result, dict):
            return result
        if hasattr(result, "model_dump"):
            return result.model_dump()
        if hasattr(result, "dict"):
            return result.dict()
        return {"events": [], "patient_summary": {}}

    def _heuristic_extract(self, transcript: str) -> ExtractionResult:
        lines = [line.strip() for line in transcript.splitlines() if line.strip()]
        events: List[Dict[str, Any]] = []

        for idx, line in enumerate(lines):
            lowered = line.lower()
            event_type = self._infer_event_type(lowered)
            date_match = self._extract_date_fragment(line)
            is_candidate = event_type != "other" or date_match is not None or "history" in lowered
            if not is_candidate:
                continue

            title = self._title_from_line(line, event_type)
            events.append(
                {
                    "id": f"evt-{idx + 1}",
                    "date": date_match,
                    "event_type": event_type,
                    "title": title,
                    "summary": self._summary_from_line(line, event_type),
                    "confidence_score": 0.6 if event_type != "other" else 0.4,
                    "source_snippet": line[:420],
                    "ai_inferred": date_match is None,
                }
            )

        summary = self._build_summary(transcript, events)
        return ExtractionResult(events=events, patient_summary=summary, warnings=[])

    @staticmethod
    def _infer_event_type(line: str) -> str:
        if any(k in line for k in ["heart rate", "respiratory rate", "temperature", "weight", "bcs"]):
            return "vitals"
        if any(k in line for k in ["physical exam", "exam:", "auscultation", "palpation"]):
            return "physical_exam"
        if any(k in line for k in ["cbc", "chemistry", "lab", "blood work", "urinalysis", "radiograph", "cytology"]):
            return "diagnostic"
        if any(k in line for k in ["started", "treatment", "therapy", "carprofen", "apoquel", "osurnia", "claro", "surgery", "tplo", "procedure"]):
            return "treatment"
        if any(k in line for k in ["vaccine", "vaccination", "rabies", "dhpp", "bordetella", "recommend", "follow-up", "diet", "monitor", "booster"]):
            return "recommendations"
        return "history"

    @staticmethod
    def _extract_date_fragment(line: str) -> str | None:
        patterns = [
            r"\b\d{4}-\d{2}-\d{2}\b",
            r"\b\d{1,2}/\d{1,2}/\d{2,4}\b",
            r"\b(?:Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+\d{4}\b",
            r"\b\d{4}\b",
        ]
        for pattern in patterns:
            match = re.search(pattern, line, re.IGNORECASE)
            if match:
                return match.group(0)
        return None

    @staticmethod
    def _title_from_line(line: str, event_type: str) -> str:
        if event_type == "physical_exam":
            return "Physical examination"
        if event_type == "vitals":
            return "Vitals recorded"
        if event_type == "diagnostic":
            return "Diagnostic update"
        if event_type == "treatment":
            return "Treatment plan"
        if event_type == "recommendations":
            return "Recommendations"
        if "allergy" in line.lower() or "penicillin" in line.lower():
            return "Relevant history alert"
        return line[:60]

    @staticmethod
    def _summary_from_line(line: str, event_type: str) -> str:
        text = re.sub(r"^\s*[-*]?\s*(?:\d{1,2}/\d{1,2}/\d{2,4}|\d{4}-\d{2}-\d{2}|\d{4})\s*[-:]*\s*", "", line).strip()
        if ":" in text:
            text = text.split(":", 1)[1].strip()
        text = re.sub(r"\b(?:owner reports|exam|assessment|plan|treatment|diagnosis|procedure|vaccines administered|vaccines given)\b[:\s-]*", "", text, flags=re.IGNORECASE)
        text = re.sub(r"\s+", " ", text).strip(" .;")
        lowered = text.lower()

        sentence_parts = [part.strip(" .;") for part in re.split(r"[.;]", text) if part.strip()]
        primary = sentence_parts[0] if sentence_parts else text

        if event_type == "vitals":
            return primary[:90] or "Vitals documented"
        if event_type == "physical_exam":
            return primary[:90] or "Physical exam findings documented"
        if event_type == "diagnostic":
            return primary[:90] or "Diagnostics reviewed"
        if event_type == "treatment":
            if len(sentence_parts) > 1 and any(term in lowered for term in ["carprofen", "apoquel", "tpol", "tplo", "surgery"]):
                return f"{primary}; {sentence_parts[1]}"[:110]
            return primary[:90] or "Treatment discussed or provided"
        if event_type == "recommendations":
            return primary[:90] or "Recommendations and follow-up documented"

        history_keywords = [
            "itching",
            "head shaking",
            "ear odor",
            "lameness",
            "vomiting",
            "facial swelling",
            "recurrent otitis",
            "osteoarthritis",
            "penicillin allergy",
        ]
        for keyword in history_keywords:
            if keyword in lowered:
                return keyword.capitalize()

        concise = primary
        words = concise.split()
        return " ".join(words[:12])

    @staticmethod
    def _build_summary(transcript: str, events: List[Dict[str, Any]]) -> Dict[str, Any]:
        lowered = transcript.lower()

        chronic = []
        recurring = []
        meds = []
        alerts = []

        if "chronic ear" in lowered or "otitis" in lowered:
            chronic.append("Chronic ear disease")
            recurring.append("Recurrent otitis flares")
        if "arthritis" in lowered:
            chronic.append("Osteoarthritis")
        if "penicillin" in lowered:
            alerts.append("Penicillin allergy")
        if "carprofen" in lowered:
            meds.append("Carprofen")
        if "apoquel" in lowered:
            meds.append("Apoquel")
        if "rabies" in lowered and "dhpp" in lowered:
            alerts.append("Core vaccinations documented")

        if not chronic and events:
            chronic.append("See timeline events for documented chronic history")
        if not recurring and len(events) > 2:
            recurring.append("Repeated clinical follow-up visits")

        return {
            "chronic_conditions": chronic,
            "active_medications": list(dict.fromkeys(meds)),
            "major_alerts": alerts,
            "recurring_issues": recurring,
        }
