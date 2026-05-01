$ErrorActionPreference = "Stop"

python -m compileall -q core tools voice mcp product main.py .\os tests
python -m pytest -q

Write-Host "Verification passed."

