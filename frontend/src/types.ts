export type EventType =
  | 'history'
  | 'physical_exam'
  | 'vitals'
  | 'diagnostic'
  | 'treatment'
  | 'recommendations'

export type ConfidenceLabel =
  | 'High Confidence'
  | 'Medium Confidence'
  | 'Low Confidence'
  | 'AI Inferred'

export interface TimelineEvent {
  id: string
  date: string | null
  display_date: string
  event_type: EventType
  title: string
  summary: string
  confidence_score: number
  confidence_label: ConfidenceLabel
  source_snippet: string
}

export interface PatientSummary {
  chronic_conditions: string[]
  active_medications: string[]
  major_alerts: string[]
  recurring_issues: string[]
}

export interface TimelineResponse {
  patient_summary: PatientSummary
  events: TimelineEvent[]
  disclaimer: string
  warnings: string[]
}
