from __future__ import annotations

import asyncio
import re
import urllib.parse
import urllib.request
from dataclasses import dataclass

from product.models import ResearchFinding


class Researcher:
    async def research(self, prompt: str, max_results: int = 3) -> list[ResearchFinding]:
        query = _query_from_prompt(prompt)
        return await asyncio.to_thread(self._duckduckgo_html, query, max_results)

    def _duckduckgo_html(self, query: str, max_results: int) -> list[ResearchFinding]:
        url = "https://duckduckgo.com/html/?" + urllib.parse.urlencode({"q": query})
        request = urllib.request.Request(url, headers={"User-Agent": "local-win11-agent/0.1"})
        try:
            with urllib.request.urlopen(request, timeout=8) as response:
                html = response.read().decode("utf-8", errors="replace")
        except OSError:
            return []
        findings = []
        for match in re.finditer(
            r'<a rel="nofollow" class="result__a" href="(?P<url>.*?)".*?>(?P<title>.*?)</a>',
            html,
            flags=re.DOTALL,
        ):
            title = _clean_html(match.group("title"))
            href = urllib.parse.unquote(_clean_html(match.group("url")))
            findings.append(
                ResearchFinding(title=title, url=href, summary=f"Search result for: {query}")
            )
            if len(findings) >= max_results:
                break
        return findings


def _query_from_prompt(prompt: str) -> str:
    words = re.findall(r"[A-Za-z0-9]+", prompt.lower())
    useful = [w for w in words if w not in {"make", "build", "create", "app", "website", "for"}]
    return " ".join(useful[:10] or words[:10])


def _clean_html(value: str) -> str:
    value = re.sub(r"<.*?>", "", value)
    return (
        value.replace("&amp;", "&")
        .replace("&quot;", '"')
        .replace("&#x27;", "'")
        .replace("&lt;", "<")
        .replace("&gt;", ">")
        .strip()
    )

