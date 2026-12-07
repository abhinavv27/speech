$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$venv = Join-Path $root '.venv'
$python = Get-Command python -ErrorAction SilentlyContinue
if (-not $python) { throw 'Python 3.11 or newer is required. Install Python, then reopen PowerShell.' }

if (-not (Test-Path (Join-Path $venv 'Scripts\python.exe'))) {
    python -m venv $venv
}
$venvPython = Join-Path $venv 'Scripts\python.exe'
$uvicorn = Join-Path $venv 'Scripts\uvicorn.exe'
if (-not (Test-Path $uvicorn)) {
    & $venvPython -m pip install --upgrade pip
    if ($LASTEXITCODE -ne 0) { throw 'Could not upgrade pip in the local backend environment.' }
    & $venvPython -m pip install -r (Join-Path $root 'backend\requirements.txt')
    if ($LASTEXITCODE -ne 0) { throw 'Could not install backend dependencies.' }
}
Push-Location $root
try {
    & $uvicorn backend.app.main:app --host 127.0.0.1 --port 8765
} finally {
    Pop-Location
}
