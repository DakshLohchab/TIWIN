# Contributing

## Development Setup

```powershell
.\scripts\bootstrap.ps1
.\.venv\Scripts\Activate.ps1
python -m pytest -q
```

## Safety Rules

- Keep `AGENT_DRY_RUN=true` by default.
- Do not add commands that deploy, delete files, or mutate external services without
  approval gates.
- Redact secrets from logs, audit files, screenshots, and test fixtures.
- Add tests for every new tool or orchestrator path.

## Pull Request Checklist

- Tests pass with `python -m pytest -q`.
- `python -m compileall -q core tools voice mcp product main.py .\os tests` passes.
- New user-facing behavior is documented in `README.md`.
- Risky behavior is covered by approval policy or dry-run mode.

