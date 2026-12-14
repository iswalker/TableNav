<#
.SYNOPSIS
  Rebuild TableNav.exe and, if TableNav is running, restart it with the same tabs open.

.DESCRIPTION
  0. If none of TableNav.cs / AssemblyInfo.cs / Logo.ico / build.bat is newer than
     TableNav.exe (e.g. an HTML-only edit), exits immediately without touching the running
     app. -Force overrides this.
  1. Compiles to TableNav.new.exe. A failed build leaves the running app and TableNav.exe
     untouched.
  2. If TableNav is running, asks it to save every unsaved tab (no dialogs), record which
     tabs are open (active tab first), and quit.
  3. Swaps the new exe into place and relaunches; the new instance reopens the same tabs.

  If TableNav was not running it just builds (add -Run to launch it afterwards).
  Edits to TableNav.html alone need no rebuild: the exe serves the file from disk.

.PARAMETER Force    Rebuild and restart even if the core sources look unchanged.
.PARAMETER Run      Launch TableNav after building even if it wasn't running.
#>
[CmdletBinding()]
param(
    [switch]$Force,
    [switch]$Run
)

$ErrorActionPreference = 'Stop'
$dir     = $PSScriptRoot
$exe     = Join-Path $dir 'TableNav.exe'
$newExe  = Join-Path $dir 'TableNav.new.exe'
$portFile = Join-Path $dir 'TableNav.port'

function Get-RunningTableNav {
    # Match on full path so an unrelated process called "TableNav" isn't touched.
    Get-Process -Name 'TableNav' -ErrorAction SilentlyContinue |
        Where-Object { try { $_.Path -eq $exe } catch { $false } }
}

# ── 1. Build ────────────────────────────────────────────────────────────────
$sources = 'TableNav.cs', 'AssemblyInfo.cs', 'Logo.ico', 'build.bat' | ForEach-Object { Get-Item (Join-Path $dir $_) }
$newestSource = ($sources | Measure-Object LastWriteTimeUtc -Maximum).Maximum
$needBuild = $Force -or -not (Test-Path $exe) -or ((Get-Item $exe).LastWriteTimeUtc -lt $newestSource)

$built = $false
if ($needBuild) {
    if (Test-Path $newExe) { Remove-Item $newExe -Force }
    & cmd.exe /c "`"$(Join-Path $dir 'build.bat')`" `"$newExe`""
    if ($LASTEXITCODE -ne 0 -or -not (Test-Path $newExe)) {
        Write-Host "`nBuild failed - TableNav was left running and unchanged." -ForegroundColor Red
        exit 1
    }
    $built = $true
} else {
    # Nothing in the core build changed (e.g. only TableNav.html was edited): leave the
    # running app completely alone. The exe serves TableNav.html from disk, so the page
    # just needs a reload / the in-app Restart to pick up HTML changes.
    Write-Host 'No core-build changes (TableNav.cs / AssemblyInfo.cs / Logo.ico / build.bat) since the last build.'
    Write-Host 'Nothing rebuilt and TableNav was not touched. Use -Force to rebuild and restart anyway.'
    exit 0
}

# ── 2. Stop the running instance, preserving its tabs ───────────────────────
$procs = @(Get-RunningTableNav)
$wasRunning = $procs.Count -gt 0

if ($wasRunning) {
    $handedOff = $false
    if (Test-Path $portFile) {
        $port = (Get-Content $portFile -Raw).Trim()
        Write-Host "Asking TableNav (port $port) to save and close ..."
        try {
            $r = Invoke-WebRequest -Uri "http://localhost:$port/api/rebuild-prepare" -Method POST `
                    -UseBasicParsing -TimeoutSec 90
            $handedOff = $true
        } catch {
            $resp = $_.Exception.Response
            if ($resp -and [int]$resp.StatusCode -eq 404) {
                # Running instance predates the rebuild endpoint (one-time bootstrap).
                Write-Host 'The running TableNav is an older build without scripted restart support.' -ForegroundColor Yellow
            } elseif ($resp) {
                $body = $_.ErrorDetails.Message   # PS 5.1 has already consumed the response stream
                $reason = try { ($body | ConvertFrom-Json).error } catch { $body }
                Write-Host "`nNot restarting: $reason" -ForegroundColor Red
                Write-Host 'TableNav was left running; nothing was closed.'
                if ($built) { Write-Host "The new build is waiting at $newExe; re-run rebuild.ps1 once that's resolved." }
                exit 2
            } else {
                Write-Host "Could not reach TableNav: $($_.Exception.Message)" -ForegroundColor Yellow
            }
        }
    }
    if (-not $handedOff) {
        Write-Host 'Please close TableNav yourself (save when prompted). Waiting up to 2 minutes ...' -ForegroundColor Yellow
        Write-Host 'Its tabs cannot be restored automatically this one time; the last-used file will reopen.'
    }

    $deadline = (Get-Date).AddSeconds($(if ($handedOff) { 30 } else { 120 }))
    while ((Get-Date) -lt $deadline -and (Get-RunningTableNav)) { Start-Sleep -Milliseconds 200 }
    if (Get-RunningTableNav) {
        Write-Host 'TableNav did not exit in time - not swapping the exe.' -ForegroundColor Red
        exit 3
    }
}

# ── 3. Swap in the new exe (retry briefly: the OS may hold the file a moment) ─
if ($built) {
    for ($i = 0; ; $i++) {
        try { Move-Item $newExe $exe -Force; break }
        catch { if ($i -ge 25) { throw }; Start-Sleep -Milliseconds 200 }
    }
    Write-Host 'Installed new TableNav.exe.'
}

# ── 4. Relaunch ─────────────────────────────────────────────────────────────
if ($wasRunning -or $Run) {
    Start-Process -FilePath $exe -WorkingDirectory $dir
    Write-Host $(if ($wasRunning) { 'TableNav restarted with the same tabs.' } else { 'TableNav launched.' }) -ForegroundColor Green
} else {
    Write-Host 'Done. (TableNav was not running; use -Run to launch it.)' -ForegroundColor Green
}
