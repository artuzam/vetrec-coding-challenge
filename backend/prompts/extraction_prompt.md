# VetRec Timeline Extraction Prompt Notes

The extraction function should:

- identify chronology-relevant events from veterinary transcript text
- classify event type into controlled vocabulary
- include concise summary text
- include confidence score between 0 and 1
- include source_snippet copied from transcript
- infer clinically useful tags

Important safety constraints:

- do not claim certainty when evidence is weak
- preserve unknown dates as null
- mark inferred records when chronology is uncertain
- produce structured JSON only
