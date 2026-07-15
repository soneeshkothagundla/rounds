from __future__ import annotations

import json
import re
from typing import Any

import httpx

from .config import settings


class LLMClient:
    """OpenAI-compatible chat client with a deterministic mock mode."""

    def __init__(
        self,
        *,
        base_url: str | None = None,
        api_key: str | None = None,
        model: str | None = None,
        use_mock: bool = False,
    ) -> None:
        self.base_url = (base_url or settings.llm_base_url).rstrip("/")
        self.api_key = api_key or settings.llm_api_key
        self.model = model or settings.llm_model
        self.use_mock = use_mock or settings.use_mock

    async def chat_json(
        self,
        *,
        system: str,
        user: str,
        temperature: float | None = None,
        mock_payload: dict[str, Any] | None = None,
    ) -> dict[str, Any]:
        if self.use_mock:
            return mock_payload or {"message": "Mock response.", "hypotheses": [], "tests": []}

        payload = {
            "model": self.model,
            "temperature": temperature if temperature is not None else settings.temperature,
            "messages": [
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            "response_format": {"type": "json_object"},
        }
        headers = {"Authorization": f"Bearer {self.api_key}", "Content-Type": "application/json"}
        async with httpx.AsyncClient(timeout=120.0) as client:
            try:
                resp = await client.post(f"{self.base_url}/chat/completions", json=payload, headers=headers)
                resp.raise_for_status()
            except Exception:
                # Fallback without response_format for Ollama / older servers
                payload.pop("response_format", None)
                resp = await client.post(f"{self.base_url}/chat/completions", json=payload, headers=headers)
                resp.raise_for_status()
            data = resp.json()
            content = data["choices"][0]["message"]["content"]
            return _parse_json(content)


def _parse_json(text: str) -> dict[str, Any]:
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError:
        match = re.search(r"\{[\s\S]*\}", text)
        if match:
            return json.loads(match.group(0))
        raise ValueError(f"LLM did not return JSON: {text[:200]}")