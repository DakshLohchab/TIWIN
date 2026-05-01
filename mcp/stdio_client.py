from __future__ import annotations

import asyncio
import json
import logging
from pathlib import Path
from typing import Any

from mcp.jsonrpc import JsonRpcError, JsonRpcNotification, JsonRpcRequest

logger = logging.getLogger(__name__)


class MCPStdioClient:
    def __init__(
        self,
        command: str,
        args: list[str] | None = None,
        cwd: Path | None = None,
        env: dict[str, str] | None = None,
        request_timeout: float = 30.0,
    ) -> None:
        self.command = command
        self.args = args or []
        self.cwd = cwd
        self.env = env
        self.request_timeout = request_timeout
        self.process: asyncio.subprocess.Process | None = None
        self._stderr_task: asyncio.Task[None] | None = None
        self._next_id = 1
        self._lock = asyncio.Lock()

    async def start(self) -> None:
        if self.process and self.process.returncode is None:
            return
        self.process = await asyncio.create_subprocess_exec(
            self.command,
            *self.args,
            cwd=str(self.cwd) if self.cwd else None,
            env=self.env,
            stdin=asyncio.subprocess.PIPE,
            stdout=asyncio.subprocess.PIPE,
            stderr=asyncio.subprocess.PIPE,
        )
        self._stderr_task = asyncio.create_task(self._drain_stderr())
        logger.info("Started MCP server: %s %s", self.command, " ".join(self.args))

    async def request(self, method: str, params: dict[str, Any] | None = None) -> dict[str, Any]:
        await self.start()
        assert self.process and self.process.stdin and self.process.stdout
        async with self._lock:
            request_id = self._next_id
            self._next_id += 1
            request = JsonRpcRequest(id=request_id, method=method, params=params)
            self.process.stdin.write((json.dumps(request.as_dict()) + "\n").encode("utf-8"))
            await self.process.stdin.drain()
            while True:
                raw = await asyncio.wait_for(self.process.stdout.readline(), self.request_timeout)
                if not raw:
                    raise EOFError("MCP server closed stdout")
                message = json.loads(raw.decode("utf-8"))
                if message.get("id") != request_id:
                    continue
                if "error" in message:
                    error = message["error"]
                    raise JsonRpcError(
                        code=int(error.get("code", -32000)),
                        message=str(error.get("message", "unknown error")),
                        data=error.get("data"),
                    )
                result = message.get("result", {})
                if not isinstance(result, dict):
                    raise ValueError("MCP response result must be an object")
                return result

    async def notify(self, method: str, params: dict[str, Any] | None = None) -> None:
        await self.start()
        assert self.process and self.process.stdin
        notification = JsonRpcNotification(method=method, params=params)
        self.process.stdin.write((json.dumps(notification.as_dict()) + "\n").encode("utf-8"))
        await self.process.stdin.drain()

    async def initialize(self, client_name: str = "local-win11-agent") -> dict[str, Any]:
        result = await self.request(
            "initialize",
            {
                "protocolVersion": "2024-11-05",
                "capabilities": {"tools": {}},
                "clientInfo": {"name": client_name, "version": "0.1.0"},
            },
        )
        await self.notify("notifications/initialized")
        return result

    async def list_tools(self) -> list[dict[str, Any]]:
        result = await self.request("tools/list")
        tools = result.get("tools", [])
        if not isinstance(tools, list):
            raise ValueError("MCP tools/list result must contain a tools array")
        return tools

    async def call_tool(self, name: str, arguments: dict[str, Any]) -> dict[str, Any]:
        return await self.request("tools/call", {"name": name, "arguments": arguments})

    async def stop(self) -> None:
        if not self.process:
            return
        if self.process.returncode is None:
            self.process.terminate()
            try:
                await asyncio.wait_for(self.process.wait(), timeout=5)
            except asyncio.TimeoutError:
                self.process.kill()
                await self.process.wait()
        self.process = None
        if self._stderr_task:
            self._stderr_task.cancel()
            self._stderr_task = None

    async def _drain_stderr(self) -> None:
        assert self.process and self.process.stderr
        while True:
            line = await self.process.stderr.readline()
            if not line:
                return
            logger.debug("MCP stderr: %s", line.decode("utf-8", errors="replace").rstrip())
