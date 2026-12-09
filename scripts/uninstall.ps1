# Removes reskin from Windows: puts Spotify's original look back, deletes
# reskin's backup and state, then the program and its PATH entry.
#
#   irm https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/uninstall.ps1 | iex
#
# Set $env:RESKIN_PURGE = "1" first to also delete the themes you made.
$ErrorActionPreference = "Stop"

$dir = Join-Path $env:LOCALAPPDATA "Programs\reskin"
$exe = Join-Path $dir "reskin.exe"
if (-not (Test-Path $exe)) {
    $cmd = Get-Command reskin -ErrorAction SilentlyContinue
    if (-not $cmd) { throw "reskin is not installed." }
    $exe = $cmd.Source
    $dir = Split-Path $exe
}

# Spotify first: the program is deleted only once Spotify is clean.
$uninstallArgs = @("uninstall", "-y", "-r")
if ($env:RESKIN_PURGE -eq "1") { $uninstallArgs += "--purge" }
& $exe @uninstallArgs
if ($LASTEXITCODE -ne 0) { throw "reskin uninstall failed; the program was left in place." }

Remove-Item -Force $exe
if ((Get-ChildItem $dir -ErrorAction SilentlyContinue | Measure-Object).Count -eq 0) { Remove-Item -Force $dir }

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
$kept = ($userPath -split ";") | Where-Object { $_ -and $_ -ne $dir }
[Environment]::SetEnvironmentVariable("Path", ($kept -join ";"), "User")
Write-Host "Removed $exe"
