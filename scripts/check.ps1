[CmdletBinding()]
param([switch]$Browser)
$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot
$python = Join-Path $project '.venv/Scripts/python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Create .venv and install dependencies first.' }
Push-Location $project
try {
    $env:APP_MODE = 'demo'
    $env:PYTHONPATH = "$project;$project/backend"
    & $python -m ruff check backend ml knowledge_base
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    & $python -m pytest -q backend/tests ml/tests
    if ($LASTEXITCODE) { exit $LASTEXITCODE }
    Set-Location frontend
    foreach ($check in @('lint','test','build')) {
        & npm.cmd run $check
        if ($LASTEXITCODE) { exit $LASTEXITCODE }
    }
    if ($Browser) { & npm.cmd run e2e; exit $LASTEXITCODE }
} finally { Pop-Location }

