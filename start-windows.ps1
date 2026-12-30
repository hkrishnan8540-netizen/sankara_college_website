$ErrorActionPreference = 'Stop'
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    Write-Host 'Port 3000 is already in use. Open http://localhost:3000 if the website is running.'
    Write-Host 'Stop the existing server with Ctrl+C before starting another instance.'
    exit 1
}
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
