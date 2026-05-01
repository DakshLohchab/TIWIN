from __future__ import annotations

import asyncio
from pathlib import Path

from product.models import BrowserVerificationResult


class BrowserVerifier:
    def __init__(self, screenshot_dir: Path, timeout_ms: int = 30_000) -> None:
        self.screenshot_dir = screenshot_dir
        self.timeout_ms = timeout_ms

    async def verify_url(self, url: str, name: str = "browser-verification") -> BrowserVerificationResult:
        try:
            from playwright.async_api import async_playwright
        except ImportError:
            return BrowserVerificationResult(
                ok=False,
                url=url,
                notes="Playwright is not installed. Run `pip install playwright` and `playwright install chromium`.",
            )
        self.screenshot_dir.mkdir(parents=True, exist_ok=True)
        screenshot = self.screenshot_dir / f"{name}.png"
        console_errors: list[str] = []
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            page = await browser.new_page(viewport={"width": 1440, "height": 1000})
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            try:
                response = await page.goto(url, wait_until="networkidle", timeout=self.timeout_ms)
                await page.screenshot(path=str(screenshot), full_page=True)
            finally:
                await browser.close()
        ok = not console_errors and response is not None and response.ok
        return BrowserVerificationResult(
            ok=ok,
            url=url,
            screenshot_path=screenshot,
            console_errors=console_errors,
            notes="Browser page loaded and screenshot captured." if ok else "Browser verification found issues.",
        )

    async def verify_local_dev_server(
        self,
        cwd: Path,
        dev_command: str,
        url: str = "http://127.0.0.1:5173",
    ) -> BrowserVerificationResult:
        process = await asyncio.create_subprocess_shell(
            dev_command,
            cwd=str(cwd),
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.STDOUT,
        )
        try:
            await asyncio.sleep(4)
            return await self.verify_url(url)
        finally:
            process.kill()
            await process.wait()

