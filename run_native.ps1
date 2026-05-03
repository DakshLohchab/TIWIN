# Set up the environment for Rust and C++ Build Tools
$env:Path += ";$env:USERPROFILE\.cargo\bin;C:\Program Files (x86)\Microsoft Visual Studio\18\BuildTools\VC\Tools\MSVC\14.50.35717\bin\Hostx64\x64"

Write-Host "Starting Backend..." -ForegroundColor Green
Start-Process python -ArgumentList "main.py serve" -NoNewWindow

Write-Host "Starting Native Desktop App..." -ForegroundColor Cyan
cd gui
npm run tauri dev
