$ErrorActionPreference = 'Stop'
$repoUrl = 'git@github.com:abhinavv27/speech.git'

$git = Get-Command git -ErrorAction SilentlyContinue
if (-not $git) {
    $gitCandidates = @(
        "$env:ProgramFiles\Git\cmd\git.exe",
        "$env:LocalAppData\Programs\Git\cmd\git.exe"
    )
    $gitPath = $gitCandidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($gitPath) {
        $env:Path = "$(Split-Path $gitPath);$env:Path"
        $git = Get-Command git -ErrorAction SilentlyContinue
    }
}
if (-not $git) {
    throw 'Git was not found. Install Git for Windows, then reopen PowerShell.'
}

function Invoke-Git {
    param([Parameter(ValueFromRemainingArguments = $true)][string[]]$GitArgs)
    & git @GitArgs
    if ($LASTEXITCODE -ne 0) {
        throw "git $($GitArgs -join ' ') failed with exit code $LASTEXITCODE."
    }
}

$windowsSsh = "$($env:WINDIR -replace '\\', '/')/System32/OpenSSH/ssh.exe"
if (Test-Path $windowsSsh) {
    Invoke-Git config core.sshCommand $windowsSsh
}

if (-not (Test-Path '.git')) {
    Invoke-Git init -b main
}

$name = (& git config user.name).Trim()
if ($LASTEXITCODE -ne 0 -or -not $name) {
    $name = Read-Host 'Enter your Git commit name'
    if (-not $name) { throw 'A commit name is required.' }
    Invoke-Git config user.name $name
}
$email = (& git config user.email).Trim()
if ($LASTEXITCODE -ne 0 -or -not $email) {
    $email = Read-Host 'Enter your Git commit email'
    if (-not $email) { throw 'A commit email is required.' }
    Invoke-Git config user.email $email
}

$remotes = @(git remote)
if ($LASTEXITCODE -ne 0) { throw 'Could not read configured Git remotes.' }
if ($remotes -contains 'origin') {
    $currentOrigin = (& git remote get-url origin).Trim()
    if ($LASTEXITCODE -ne 0) { throw 'Could not read the origin remote URL.' }
    if ($currentOrigin -ne $repoUrl) {
        throw "The existing origin is '$currentOrigin'. Check it before changing remotes."
    }
} else {
    Invoke-Git remote add origin $repoUrl
}

Invoke-Git add README.md LICENSE CONTRIBUTING.md CODE_OF_CONDUCT.md .gitignore .gitattributes index.html package.json package-lock.json tsconfig*.json vite.config.ts src backend run-backend.ps1 .github publish-to-github.ps1
$pendingChanges = @(git status --porcelain)
if ($LASTEXITCODE -ne 0) { throw 'Could not inspect staged changes.' }
if ($pendingChanges.Count -gt 0) {
    Invoke-Git commit -m 'Build Aster speech-to-sign prototype'
}
Invoke-Git push -u origin main

Write-Host "Published to https://github.com/abhinavv27/speech"
