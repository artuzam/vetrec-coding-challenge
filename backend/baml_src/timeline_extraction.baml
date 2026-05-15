class MedicalEvent {
  id string?
  date string?
  event_type string
  title string
  summary string
  confidence_score float?
  source_snippet string
  ai_inferred bool?
}

class PatientSummary {
  chronic_conditions string[]?
  active_medications string[]?
  major_alerts string[]?
  recurring_issues string[]?
  problem_list string[]?
  surgical_history string[]?
  medication_history string[]?
  vaccine_history string[]?
  allergy_history string[]?
}

class TimelineExtractionResult {
  events MedicalEvent[]
  patient_summary PatientSummary?
}

function ExtractVetMedicalTimeline(transcript: string, model: string?) -> TimelineExtractionResult {
  client VetRecOpenAI
  prompt #"
You are extracting structured veterinary medical history events from a plain text transcript.

Rules:
- Return one JSON object only. Do not return a top-level array.
- The object must have exactly these top-level keys: "events" and "patient_summary".
- The value of "events" must be an array of event objects.
- The value of "patient_summary" must be an object.
- Do not wrap the response in markdown, code fences, or commentary.
- Extract chronology-relevant events only.
- Preserve source traceability with source_snippet from transcript.
- confidence_score should be between 0 and 1 when present.
- event_type must be exactly one of: history, physical_exam, vitals, diagnostic, treatment, recommendations.
- Use evidence-first labeling: decide the category from the explicit text, not from general context.
- If one note contains multiple clearly separate actions, split them into multiple events.
- Do not use a weaker category when a more specific one is available.
- Do not use history as a catch-all for exam, diagnostics, treatment, or recommendations.
- These are the category rules in priority order:
  1. vitals: numeric measurements or vital signs taken during the visit.
  2. physical_exam: hands-on exam findings or exam description by the doctor.
  3. diagnostic: labs, imaging, cytology, test results, diagnoses documented as findings.
  4. treatment: medications started/stopped/given, procedures performed, therapies administered.
  5. recommendations: vaccines, follow-up, diet, monitoring, or other advice.
  6. history: presenting complaint, past history, problem list, chronic conditions, allergies, prior surgeries.
- If a note mixes categories, either split it or choose the more specific category over history.
- Positive examples:
  - history: "2-year history of intermittent vomiting", "probable penicillin allergy", "prior TPLO in 2021"
  - physical_exam: "abdominal discomfort on palpation", "ears erythematous on exam", "normal heart and lung auscultation"
  - vitals: "temperature 102.5 F, heart rate 120 bpm, respiratory rate 30 bpm"
  - diagnostic: "CBC showed mild ALP elevation", "cytology with cocci and yeast", "ultrasound revealed splenic mass"
  - treatment: "started maropitant", "TPLO performed", "carprofen given as needed"
  - recommendations: "recommend recheck in 2 weeks", "continue weekly ear cleaning", "vaccines current"
- Negative examples:
  - do not label "otitis externa diagnosed" as history if the same note also contains diagnostic or treatment details that can be split out.
  - do not label "started Apoquel" as recommendations.
  - do not label "rabies and DHPP current" as treatment; it is recommendations or preventive follow-up.
- each entry in the transcript can generate multiple events, but each event should be distinct and non-overlapping in source_snippet.
- If no reliable date exists, use null date and set ai_inferred=true.
- Keep title concise and clinically meaningful.
- Keep summary concise and factual.
- Summary must be shorter than source_snippet and should capture only the key clinical point.
- Always include patient_summary. If evidence is limited, use empty arrays for each summary field.
- Prefer these patient_summary keys: chronic_conditions, active_medications, major_alerts, recurring_issues.
- If patient_summary also includes alternate keys, keep them concise and factual.

Example output shape:
{
  "events": [
    {
      "event_type": "history",
      "date": "2019-03-11",
      "ai_inferred": false,
      "title": "Mild seasonal pruritus",
      "summary": "Owner reports mild seasonal itching.",
      "source_snippet": "Mild seasonal pruritus noted by owner.",
      "confidence_score": 0.95
    }
  ],
  "patient_summary": {
    "chronic_conditions": ["seasonal pruritus"],
    "active_medications": [],
    "major_alerts": [],
    "recurring_issues": ["seasonal itching"]
  }
}

Transcript:
{{ transcript }}
  "#
}
