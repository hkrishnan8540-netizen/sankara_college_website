$ErrorActionPreference = 'Stop'
$projectDir = $PSScriptRoot
$nodeVersion = (Get-Content (Join-Path $projectDir '.nvmrc') -Raw).Trim()
$architecture = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
$nodeArch = switch ($architecture) {
    'X64' { 'x64' }
    'Arm64' { 'arm64' }
    default { throw "Unsupported Windows architecture: $architecture" }
}
$archiveName = "node-v$nodeVersion-win-$nodeArch.zip"
$toolsDir = Join-Path $projectDir '.tools'
$nodeDir = Join-Path $toolsDir "node-v$nodeVersion-win-$nodeArch"
New-Item -ItemType Directory -Path $toolsDir -Force | Out-Null

if (-not (Test-Path (Join-Path $nodeDir 'node.exe'))) {
    $downloadBase = "https://nodejs.org/dist/v$nodeVersion"
    $archivePath = Join-Path $toolsDir $archiveName
    $checksumPath = Join-Path $toolsDir "SHASUMS256-$nodeVersion.txt"
    Invoke-WebRequest -Uri "$downloadBase/$archiveName" -OutFile $archivePath
    Invoke-WebRequest -Uri "$downloadBase/SHASUMS256.txt" -OutFile $checksumPath
    $checksumLine = Get-Content $checksumPath | Where-Object { $_ -match ("^[a-fA-F0-9]{64}\s+" + [regex]::Escape($archiveName) + '$') }
    if (-not $checksumLine) { throw 'Node archive checksum was not found.' }
    $expectedHash = ($checksumLine -split '\s+')[0]
    $actualHash = (Get-FileHash -Path $archivePath -Algorithm SHA256).Hash
    if ($actualHash -ne $expectedHash) { throw 'Node archive checksum mismatch.' }
    Expand-Archive -LiteralPath $archivePath -DestinationPath $toolsDir -Force
}

$env:Path = "$nodeDir;$env:Path"
Push-Location $projectDir
try {
    & (Join-Path $nodeDir 'node.exe') --version
    & (Join-Path $nodeDir 'npm.cmd') ci
    if ($LASTEXITCODE -ne 0) {
        throw 'npm ci failed. Stop other servers using this project and check the npm error above.'
    }
    $lockHash = (Get-FileHash (Join-Path $projectDir 'package-lock.json') -Algorithm SHA256).Hash
    Set-Content -LiteralPath (Join-Path $toolsDir 'dependencies.sha256') -Value "${nodeVersion}:$lockHash"
    Write-Host 'Setup complete. Run start-windows.ps1 to start the website.'
} finally {
    Pop-Location
}
