param(
  [switch]$InstallPlaywright
)

$ErrorActionPreference = "Stop"

if (-not (Test-Path ".venv")) {
  python -m venv .venv
}

.\.venv\Scripts\python.exe -m pip install --upgrade pip
.\.venv\Scripts\python.exe -m pip install -r requirements.txt

if (-not (Test-Path ".env")) {
  Copy-Item ".env.example" ".env"
}

if ($InstallPlaywright) {
  .\.venv\Scripts\python.exe -m playwright install chromium
}

Write-Host "Bootstrap complete. Activate with: .\.venv\Scripts\Activate.ps1"

