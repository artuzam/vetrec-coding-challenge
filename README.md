# VetRec Medical Timeline

AI-powered veterinary medical timeline extraction from unstructured transcripts.

## Setup and Run Instructions

### Backend

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env  # Add your API key here
uvicorn main:app --reload --port 8000
```

### Frontend

```bash
cd frontend
npm install
npm run dev
```

App runs at `http://localhost:5173` and calls the backend at `http://localhost:8000`.

## LLM Provider and Configuration

The project uses **OpenAI GPT-4** for medical event extraction via BAML.

To configure:
1. Create `backend/.env` from `backend/.env.example`
2. Add your OpenAI API key: `OPENAI_API_KEY=sk-...`
3. Restart the backend server

If BAML is unavailable, the backend gracefully falls back to heuristic extraction with warnings.

## Design Decisions and Tradeoffs

- **Structured extraction over free-form**: Use BAML for typed extraction contracts, safer than ad hoc JSON prompting.
- **Deterministic normalization**: All LLM outputs are validated, normalized, and filtered. Protects UI from malformed AI data.
- **Chronology-first UI**: Events grouped by year, newest first. Supports rapid chart review.
- **Source snippets**: Every extracted event includes the original transcript snippet for verification.
- **Confidence labels**: Explicit uncertainty signals (High/Medium/Low/AI Inferred) so clinicians inspect low-confidence events.
- **Fallback extraction**: If BAML fails, heuristic extractor ensures graceful degradation.
- **Lightweight architecture**: Minimal infra, modular design. Prioritizes reliability over scale.

## Future Improvements

1. **User corrections**: Add editable events with audit trail for chart corrections.
2. **Fuzzy dates**: Normalize relative dates ("last spring", "two years ago") to absolute dates.
3. **Per-field confidence**: Show confidence for individual fields (date, event type, summary), not just events.
4. **Multi-document merge**: Support ingesting multiple transcripts and merging timelines.
5. **Comprehensive tests**: Edge case tests for normalization, sorting, and date parsing.
6. **Authentication**: Role-based access control and user-scoped data for production deployment.
