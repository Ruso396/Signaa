from __future__ import annotations

import os
import re
from typing import List

try:
    import httpx  # type: ignore[import]
except ImportError:  # httpx is optional; HF calls will be disabled
    httpx = None  # type: ignore[assignment]
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel


app = FastAPI()
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class ProcessRequest(BaseModel):
    text: str


class ProcessResponse(BaseModel):
    gestures: List[str]


# Canonical gloss mapping.
# Left side: raw token (lowercase, can include tanglish)
# Right side: canonical gloss word in UPPER_SNAKE form.
CANONICAL_GLOSS_MAP: dict[str, str] = {
    # English keywords
    "hello": "HELLO",
    "hi": "HELLO",
    "hey": "HELLO",
    "thanks": "THANK",
    "thank": "THANK",
    "please": "THANK",
    "yes": "YES",
    "no": "NO",
    "help": "HELP",
    "sorry": "SORRY",
    "friend": "FRIEND",
    "love": "LOVE",
    "good": "GOOD",
    "bad": "BAD",
    "morning": "MORNING",
    "evening": "EVENING",
    "night": "NIGHT",
    "water": "WATER",
    "food": "FOOD",
    "home": "HOME",
    "work": "WORK",
    "name": "NAME",
    "nice": "NICE",
    "meet": "MEET",
    "you": "YOU",
    "goodbye": "GOODBYE",
    "bye": "GOODBYE",
    "welcome": "WELCOME",
    "i": "I",
    "me": "I",
    "want": "WANT",
    # Simple tanglish examples
    "vanakam": "HELLO",
    "vannakam": "HELLO",
    "naan": "I",
    "venum": "WANT",
}


HF_MODEL_ID = os.getenv("HF_MODEL_ID", "google/mt5-small")
HF_API_URL = os.getenv(
    "HF_API_URL",
    f"https://api-inference.huggingface.co/models/{HF_MODEL_ID}",
)
HF_API_TOKEN = os.getenv("HF_API_TOKEN")


def _call_hf_model(text: str) -> str | None:
    """Call HuggingFace Inference API (if configured) to normalize text.

    This is deliberately tolerant of different text2text model outputs and
    falls back to None on any error so we always have a rule-based path.
    """

    if not HF_API_TOKEN or httpx is None:
        return None

    headers = {"Authorization": f"Bearer {HF_API_TOKEN}"}
    payload = {"inputs": text}

    try:
        resp = httpx.post(HF_API_URL, headers=headers, json=payload, timeout=20.0)
        resp.raise_for_status()
    except Exception:
        return None

    try:
        data = resp.json()
    except Exception:
        return None

    # Common response shapes for text-generation / text2text models.
    try:
        if isinstance(data, list) and data:
            item = data[0]
            if isinstance(item, dict):
                if "generated_text" in item:
                    return str(item["generated_text"])
                if "summary_text" in item:
                    return str(item["summary_text"])
        if isinstance(data, dict) and "generated_text" in data:
            return str(data["generated_text"])
    except Exception:
        return None

    return None


def _normalize_to_gloss_tokens(raw: str) -> list[str]:
    """Convert free-form text into a list of gloss tokens."""
    raw = raw.strip()
    if not raw:
        return []

    # Only keep alphabetic tokens to avoid punctuation / emojis.
    words = re.findall(r"[A-Za-z]+", raw.lower())
    glosses: list[str] = []

    for w in words:
        gloss = CANONICAL_GLOSS_MAP.get(w)
        if gloss is None:
            # Fallback: treat the uppercase form as its own gloss token.
            gloss = w.upper()
        glosses.append(gloss)

    # A very small heuristic to remove immediate duplicates like "GOOD GOOD".
    deduped: list[str] = []
    for g in glosses:
        if not deduped or deduped[-1] != g:
            deduped.append(g)
    return deduped


def text_to_gestures(text: str) -> list[str]:
    """Main pipeline: text -> gloss tokens."""
    text = text.strip()
    if not text:
        return []

    # 1. Try AI normalization with a HuggingFace model (if configured).
    ai_text = _call_hf_model(text)

    # 2. If the model returned something, gloss that; otherwise, gloss the raw text.
    source_text = ai_text if ai_text else text
    return _normalize_to_gloss_tokens(source_text)


@app.post("/process", response_model=ProcessResponse)
def process(req: ProcessRequest) -> ProcessResponse:
    gestures = text_to_gestures(req.text)
    return ProcessResponse(gestures=gestures)
