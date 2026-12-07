$ErrorActionPreference = 'Stop'
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$node = Get-Command node -ErrorAction SilentlyContinue
$npm = Get-Command npm.cmd -ErrorAction SilentlyContinue
if (-not $node -or -not $npm) { throw 'Install Node.js 22.12 or newer, reopen PowerShell, then run this launcher again.' }
if (-not (Test-Path (Join-Path $root '.venv\Scripts\python.exe'))) {
    $python = Get-Command python -ErrorAction SilentlyContinue
    if (-not $python) { throw 'Install Python 3.11 or newer, then reopen PowerShell.' }
    & python -m venv (Join-Path $root '.venv')
    if ($LASTEXITCODE -ne 0) { throw 'Could not create the local Python environment.' }
}
if (-not (Test-Path (Join-Path $root 'node_modules'))) {
    & npm.cmd ci
    if ($LASTEXITCODE -ne 0) { throw 'Could not install frontend dependencies.' }
}
$backend = Start-Process -FilePath 'powershell.exe' -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile','-ExecutionPolicy','Bypass','-File',(Join-Path $root 'run-backend.ps1'))
try {
    Start-Sleep -Seconds 2
    Start-Process 'http://127.0.0.1:5173'
    Push-Location $root
    try { & npm.cmd run dev } finally { Pop-Location }
} finally {
    if ($backend -and -not $backend.HasExited) { Stop-Process -Id $backend.Id -Force -ErrorAction SilentlyContinue }
}
