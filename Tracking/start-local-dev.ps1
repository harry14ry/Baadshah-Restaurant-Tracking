$ErrorActionPreference = 'Stop'

$previousHost = $env:HOST
$previousPort = $env:PORT
$previousLocalDevelopmentMode = $env:LOCAL_DEVELOPMENT_MODE

try {
  $nodeCommand = Get-Command node -ErrorAction SilentlyContinue
  if (-not $nodeCommand) {
    throw 'Node.js 22.13 or newer must be installed on this PC before starting the local development server.'
  }

  $nodeVersionText = (& node --version).Trim()
  if ($LASTEXITCODE -ne 0 -or $nodeVersionText -notmatch '^v(\d+\.\d+\.\d+)') {
    throw 'Could not determine the installed Node.js version.'
  }
  if ([version]$Matches[1] -lt [version]'22.13.0') {
    throw 'Node.js 22.13 or newer is required.'
  }

  $portWasSpecified = -not [string]::IsNullOrWhiteSpace($env:PORT)
  $port = if ($portWasSpecified) { [int]$env:PORT } else { 8080 }
  if (-not $portWasSpecified) {
    while ($port -le 8090) {
      $listener = [System.Net.Sockets.TcpListener]::new([System.Net.IPAddress]::Loopback, $port)
      $portAvailable = $false
      try {
        $listener.Start()
        $portAvailable = $true
      } catch {
        $portAvailable = $false
      } finally {
        $listener.Stop()
      }
      if ($portAvailable) {
        break
      }
      $port += 1
    }
    if ($port -gt 8090) {
      throw 'Ports 8080–8090 are all in use. Stop another server or set PORT to an available port.'
    }
    if ($port -ne 8080) {
      Write-Host "Port 8080 is already in use; using port $port instead."
    }
  }

  $env:HOST = '127.0.0.1'
  $env:LOCAL_DEVELOPMENT_MODE = '1'
  $env:PORT = [string]$port

  Write-Host "Starting local development mode at http://localhost:$env:PORT. Sign-in is disabled only on this PC."
  Set-Location $PSScriptRoot
  & node server.js
} finally {
  if ($null -eq $previousHost) {
    Remove-Item Env:HOST -ErrorAction SilentlyContinue
  } else {
    $env:HOST = $previousHost
  }
  if ($null -eq $previousPort) {
    Remove-Item Env:PORT -ErrorAction SilentlyContinue
  } else {
    $env:PORT = $previousPort
  }
  if ($null -eq $previousLocalDevelopmentMode) {
    Remove-Item Env:LOCAL_DEVELOPMENT_MODE -ErrorAction SilentlyContinue
  } else {
    $env:LOCAL_DEVELOPMENT_MODE = $previousLocalDevelopmentMode
  }
}
