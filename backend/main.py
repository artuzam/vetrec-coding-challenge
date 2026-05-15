from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

# Load backend/.env before importing routes so generated BAML client sees correct env vars.
load_dotenv(Path(__file__).resolve().parent / ".env")

from api.routes import router as timeline_router

app = FastAPI(
    title="VetRec Medical Timeline API",
    version="0.1.0",
    description="AI-assisted veterinary transcript extraction into a structured medical timeline.",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
async def health() -> dict[str, str]:
    return {"status": "ok"}


app.include_router(timeline_router)
