from __future__ import annotations

from dataclasses import dataclass, field
from enum import Enum
from pathlib import Path


class ProductStage(str, Enum):
    RECEIVED = "received"
    RESEARCHED = "researched"
    PLANNED = "planned"
    SCAFFOLDED = "scaffolded"
    IMPLEMENTED = "implemented"
    QA_PASSED = "qa_passed"
    BROWSER_VERIFIED = "browser_verified"
    DEPLOYMENT_PREPARED = "deployment_prepared"
    FAILED = "failed"


@dataclass(frozen=True)
class ResearchFinding:
    title: str
    url: str
    summary: str


@dataclass
class ProductPlan:
    prompt: str
    product_name: str
    audience: str
    problem: str
    core_features: list[str]
    nonfunctional_requirements: list[str]
    acceptance_criteria: list[str]
    research: list[ResearchFinding] = field(default_factory=list)


@dataclass(frozen=True)
class StackChoice:
    name: str
    frontend: str
    backend: str | None
    database: str | None
    package_manager: str
    dev_command: str
    build_command: str
    test_command: str | None = None


@dataclass
class BuildArtifact:
    root: Path
    files: list[Path]
    commands: list[str]


@dataclass
class QAResult:
    ok: bool
    command: str
    output: str


@dataclass
class BrowserVerificationResult:
    ok: bool
    url: str
    screenshot_path: Path | None = None
    console_errors: list[str] = field(default_factory=list)
    notes: str = ""


@dataclass
class DeploymentPlan:
    target: str
    commands: list[str]
    required_env: list[str]
    notes: str


@dataclass
class ProductBuildReport:
    stage: ProductStage
    plan: ProductPlan
    stack: StackChoice
    artifact: BuildArtifact | None = None
    qa_results: list[QAResult] = field(default_factory=list)
    browser_result: BrowserVerificationResult | None = None
    deployment_plan: DeploymentPlan | None = None
    error: str | None = None

