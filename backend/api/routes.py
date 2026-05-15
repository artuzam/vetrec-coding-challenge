from __future__ import annotations

from fastapi import APIRouter

from models.schemas import TimelineResponse, TranscriptRequest
from services.extraction import BamlMedicalExtractor
from services.normalization import normalize_events, normalize_summary

router = APIRouter(prefix="/api/timeline", tags=["timeline"])
extractor = BamlMedicalExtractor()


@router.post("/extract", response_model=TimelineResponse)
async def extract_timeline(request: TranscriptRequest) -> TimelineResponse:
    result = await extractor.extract(request.transcript, model=request.model)

    raw_event_count = len(result.events)
    normalized_events, normalization_warnings = normalize_events(result.events)
    normalized_summary = normalize_summary(result.patient_summary)

    dropped_count = max(raw_event_count - len(normalized_events), 0)
    diagnostics = [f"Extraction diagnostics: received={raw_event_count}, kept={len(normalized_events)}, dropped={dropped_count}"]

    warnings = [*result.warnings, *diagnostics, *normalization_warnings]

    return TimelineResponse(
        patient_summary=normalized_summary,
        events=normalized_events,
        disclaimer="AI-generated timeline. Please verify important medical details.",
        warnings=warnings,
    )
