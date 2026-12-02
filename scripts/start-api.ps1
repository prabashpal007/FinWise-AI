[CmdletBinding()]
param([int]$Port = 8000)
$ErrorActionPreference = 'Stop'
$project = Split-Path $PSScriptRoot
$python = Join-Path $project '.venv/Scripts/python.exe'
if (!(Test-Path -LiteralPath $python)) { throw 'Create .venv and install dependencies using README.md first.' }
Push-Location $project
try {
    & $python -m uvicorn app.main:app --app-dir backend --host 127.0.0.1 --port $Port --no-access-log
    exit $LASTEXITCODE
} finally { Pop-Location }

