# Local Win11 Agent

Production-oriented local Windows 11 automation and product-building agent. Reasoning is
delegated to a cloud LLM API, while execution, state, memory, shell sessions, browser
checks, voice I/O, audit logs, and generated files stay local.

## What It Does

- Runs a tool-mediated agentic REPL.
- Searches, edits, and AST-edits local code.
- Executes PowerShell through a persistent async subprocess.
- Streams shell output with timeout and interruption controls.
- Supports VAD-gated local Whisper STT and Edge TTS.
- Connects to external MCP servers through JSON-RPC 2.0 over stdio.
- Builds product/app scaffolds from prompts.
- Runs optional QA and browser verification.
- Prepares deployment plans for Vercel, Netlify, Docker, or custom targets.

## Directory Structure

```text
.
|-- core/
|-- mcp/
|-- os/
|-- product/
|-- tools/
|-- voice/
|-- tests/
|-- scripts/
|-- main.py
|-- pyproject.toml
|-- requirements.txt
|-- .env.example
|-- SECURITY.md
|-- CONTRIBUTING.md
`-- LICENSE
```

## Safe Defaults

- `AGENT_DRY_RUN=true`
- `AGENT_ALLOW_WORKSPACE_ESCAPE=false`
- `AGENT_ALLOW_DESTRUCTIVE_SHELL=false`
- `AGENT_REQUIRE_HIGH_RISK_APPROVAL=true`
- Audit logging can be enabled with `AGENT_AUDIT_LOG=.agent-artifacts/audit.jsonl`

These defaults let testers generate scaffolds and plans without silently mutating external
services or running risky commands.

## Setup

```powershell
.\scripts\bootstrap.ps1
.\.venv\Scripts\Activate.ps1
python -m pytest -q
```

Install browser dependencies when you want Playwright verification:

```powershell
.\scripts\bootstrap.ps1 -InstallPlaywright
```

## Run The Agent

```powershell
python main.py
```

## Launch The Native Desktop App

```powershell
python main.py desktop
```

Installed package entry point:

```powershell
local-win11-agent-desktop
```

The desktop app is a native PySide6 interface, not a web console. It is designed for
commercial desktop users who need a focused operator workspace:

- left navigation for Build, Projects, Audit, and Settings
- prompt composer for app and website generation
- safety toggles for research, install/build, browser verification, and agentic coding
- run timeline with current status
- generated project browser
- audit log viewer
- runtime safety summary

## Commercial Packaging

For a distributable Windows desktop build, package the app with PyInstaller or
`pyside6-deploy` after running the bootstrap script:

```powershell
.\scripts\bootstrap.ps1
python -m pip install pyinstaller
pyinstaller --name LocalWin11Agent --windowed desktop\launcher.py
```

## Build A Product From A Prompt

Dry-run scaffold:

```powershell
python main.py build "Build a booking website for independent yoga studios" --no-research
```

Full local verification after dependencies are installed:

```powershell
python main.py build "Build a booking website for independent yoga studios" --install --browser
```

Run an LLM implementation pass when API keys are configured:

```powershell
python main.py build "Build a booking website for independent yoga studios" --agentic --install --browser
```

## Product Builder Pipeline

```text
User prompt
-> optional web research
-> product plan and acceptance criteria
-> stack selection
-> Vite React scaffold
-> optional agentic implementation pass
-> optional npm install/build QA
-> optional Playwright browser verification
-> deployment plan preparation
```

Deployment is prepared, not silently executed. Public deployment requires an explicit
target and approval because it may consume paid resources or expose services publicly.

## Verify

```powershell
.\scripts\verify.ps1
```
