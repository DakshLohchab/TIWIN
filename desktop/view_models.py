from __future__ import annotations

from dataclasses import dataclass
from pathlib import Path


@dataclass(frozen=True)
class DesktopBuildOptions:
    prompt: str
    research: bool = True
    run_install: bool = False
    run_browser: bool = False
    agentic: bool = False
    deploy_target: str = "vercel"


@dataclass(frozen=True)
class ProjectCard:
    name: str
    path: Path
    description: str

