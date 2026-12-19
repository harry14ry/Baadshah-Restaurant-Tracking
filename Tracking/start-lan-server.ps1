$ErrorActionPreference = 'Stop'

$env:LOCAL_DEVELOPMENT_MODE = $null
$env:HOST = '0.0.0.0'
if ([string]::IsNullOrWhiteSpace($env:PORT)) {
  $env:PORT = '8080'
}
$env:ADMIN_SETUP_KEY = [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N') + [guid]::NewGuid().ToString('N')

$nodeCommand = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCommand) {
  throw 'Node.js 22.13 or newer must be installed on this PC before starting the LAN server.'
}

$nodeVersionText = (& node --version).Trim()
if ($LASTEXITCODE -ne 0 -or $nodeVersionText -notmatch '^v(\d+\.\d+\.\d+)') {
  throw 'Could not determine the installed Node.js version.'
}
if ([version]$Matches[1] -lt [version]'22.13.0') {
  throw 'Node.js 22.13 or newer is required.'
}

Write-Host "One-time setup key (use only if the setup screen asks for it): $env:ADMIN_SETUP_KEY"
Write-Host "Starting the restaurant server on port $env:PORT. Keep this window open."

Set-Location $PSScriptRoot
& node server.js
