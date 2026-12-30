$ErrorActionPreference = 'Stop'
$toolsDir = Join-Path $PSScriptRoot '.tools'
$nodeVersion = (Get-Content (Join-Path $PSScriptRoot '.nvmrc') -Raw).Trim()
$nodeDir = Get-ChildItem -Path $toolsDir -Directory -Filter "node-v$nodeVersion-win-*" -ErrorAction SilentlyContinue | Select-Object -First 1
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
