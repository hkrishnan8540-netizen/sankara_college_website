$ErrorActionPreference = 'Stop'
$listener = Get-NetTCPConnection -LocalPort 3000 -State Listen -ErrorAction SilentlyContinue | Select-Object -First 1
if ($listener) {
    Write-Host 'Port 3000 is already in use. Checking the existing website...'
    if (Test-Path (Join-Path $PSScriptRoot 'node_modules/.bin/next.cmd')) {
        & (Join-Path $PSScriptRoot 'start-windows.ps1')
        exit $LASTEXITCODE
    }
    throw 'Stop the existing server before installing dependencies.'
}
$projectDir = $PSScriptRoot
$toolsDir = Join-Path $projectDir '.tools'
$nodeVersion = (Get-Content (Join-Path $projectDir '.nvmrc') -Raw).Trim()
$lockHash = (Get-FileHash (Join-Path $projectDir 'package-lock.json') -Algorithm SHA256).Hash
$expectedStamp = "${nodeVersion}:$lockHash"
$stampPath = Join-Path $toolsDir 'dependencies.sha256'
$installedStamp = if (Test-Path $stampPath) { (Get-Content $stampPath -Raw).Trim() } else { '' }
$nodeDir = Get-ChildItem -Path $toolsDir -Directory -Filter "node-v$nodeVersion-win-*" -ErrorAction SilentlyContinue | Select-Object -First 1
$hasRuntime = $nodeDir -and (Test-Path (Join-Path $nodeDir.FullName 'node.exe'))
$hasDependencies = (Test-Path (Join-Path $projectDir 'node_modules/.bin/next.cmd')) -and
    (Test-Path (Join-Path $projectDir 'node_modules/.bin/cross-env.cmd')) -and
    (Test-Path (Join-Path $projectDir 'node_modules/.bin/tsx.cmd'))

if (-not $hasRuntime -or -not $hasDependencies -or $installedStamp -ne $expectedStamp) {
    Write-Host 'Installing the project runtime and dependencies...'
    & (Join-Path $projectDir 'setup-windows.ps1')
}
& (Join-Path $projectDir 'start-windows.ps1')
