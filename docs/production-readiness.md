# Production Readiness

The repository is configured for supervised production testing on Windows 11.

## Required Before Public Deployment

- Set a real LLM provider API key in `.env`.
- Keep `AGENT_DRY_RUN=true` for first-run validation.
- Run `python -m pytest -q`.
- Run at least one product-builder smoke test.
- Review `.agent-artifacts/audit.jsonl` after every run.

## Recommended Release Command

```powershell
python main.py build "Build a booking website for independent yoga studios" --no-research
```

For full local verification after dependencies are installed:

```powershell
python main.py build "Build a booking website for independent yoga studios" --install --browser
```

## Deployment Policy

Deployment is prepared, not silently executed. Public deployment requires an explicit
target and approval because it may consume paid resources or expose services publicly.

