$ErrorActionPreference = 'Stop'
$toolsDir = Join-Path $PSScriptRoot '.tools'
$nodeDir = Get-ChildItem -Path $toolsDir -Directory -Filter 'node-v22.24.0-win-*' -ErrorAction SilentlyContinue | Select-Object -First 1
if (-not $nodeDir -or -not (Test-Path (Join-Path $nodeDir.FullName 'node.exe'))) {
    throw 'Run setup-windows.ps1 first.'
}
$env:Path = "$($nodeDir.FullName);$env:Path"
Push-Location $PSScriptRoot
try {
    & (Join-Path $nodeDir.FullName 'npm.cmd') run dev
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
