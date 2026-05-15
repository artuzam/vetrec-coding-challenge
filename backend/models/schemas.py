from __future__ import annotations

from datetime import date as dt_date
from enum import Enum
from typing import List, Optional

from pydantic import BaseModel, Field


class EventType(str, Enum):
    history = "history"
    physical_exam = "physical_exam"
    vitals = "vitals"
    diagnostic = "diagnostic"
    treatment = "treatment"
    recommendations = "recommendations"


class ConfidenceLabel(str, Enum):
    high = "High Confidence"
    medium = "Medium Confidence"
    low = "Low Confidence"
    inferred = "AI Inferred"


class TranscriptRequest(BaseModel):
    transcript: str = Field(min_length=20, max_length=40000)
    model: str = Field(default="gpt-4.1")


class MedicalEvent(BaseModel):
    id: str
    date: Optional[dt_date] = None
    display_date: str
    event_type: EventType
    title: str = Field(min_length=3, max_length=140)
    summary: str = Field(min_length=3, max_length=500)
    confidence_score: float = Field(ge=0.0, le=1.0)
    confidence_label: ConfidenceLabel
    source_snippet: str = Field(min_length=5, max_length=600)


class PatientSummary(BaseModel):
    chronic_conditions: List[str] = Field(default_factory=list)
    active_medications: List[str] = Field(default_factory=list)
    major_alerts: List[str] = Field(default_factory=list)
    recurring_issues: List[str] = Field(default_factory=list)


class TimelineResponse(BaseModel):
    patient_summary: PatientSummary
    events: List[MedicalEvent]
    disclaimer: str
    warnings: List[str] = Field(default_factory=list)
