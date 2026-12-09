# Installs reskin on Windows from the latest GitHub release.
#
#   irm https://raw.githubusercontent.com/simplyratl/spotify-reskin/main/scripts/install.ps1 | iex
#
# Set $env:RESKIN_APPLY = "1" first to also apply the Glass theme and restart
# Spotify, and $env:RESKIN_VERSION (e.g. v0.1.0) to pick a release.
$ErrorActionPreference = "Stop"

$repo = "simplyratl/spotify-reskin"
$dir = Join-Path $env:LOCALAPPDATA "Programs\reskin"
$arch = if ($env:PROCESSOR_ARCHITECTURE -eq "ARM64") { "arm64" } else { "amd64" }
$asset = "reskin-windows-$arch.exe"
$base = if ($env:RESKIN_VERSION) { "https://github.com/$repo/releases/download/$($env:RESKIN_VERSION)" } else { "https://github.com/$repo/releases/latest/download" }

$tmp = Join-Path ([IO.Path]::GetTempPath()) ("reskin-" + [Guid]::NewGuid())
New-Item -ItemType Directory -Path $tmp | Out-Null
try {
    Write-Host "Downloading $asset..."
    Invoke-WebRequest -UseBasicParsing "$base/$asset" -OutFile (Join-Path $tmp $asset)
    Invoke-WebRequest -UseBasicParsing "$base/SHA256SUMS" -OutFile (Join-Path $tmp "SHA256SUMS")

    $line = Get-Content (Join-Path $tmp "SHA256SUMS") | Where-Object { $_ -match " $([regex]::Escape($asset))$" }
    $want = if ($line) { ($line -split " ")[0].ToLower() } else { "" }
    $got = (Get-FileHash -Algorithm SHA256 (Join-Path $tmp $asset)).Hash.ToLower()
    if (-not $want -or $want -ne $got) { throw "checksum mismatch for $asset, not installing" }

    New-Item -ItemType Directory -Force -Path $dir | Out-Null
    Move-Item -Force (Join-Path $tmp $asset) (Join-Path $dir "reskin.exe")
} finally {
    Remove-Item -Recurse -Force $tmp -ErrorAction SilentlyContinue
}
Write-Host "Installed reskin to $dir\reskin.exe"

$userPath = [Environment]::GetEnvironmentVariable("Path", "User")
if (-not (($userPath -split ";") -contains $dir)) {
    [Environment]::SetEnvironmentVariable("Path", (($userPath.TrimEnd(";") + ";" + $dir).TrimStart(";")), "User")
    $env:Path += ";$dir"
    Write-Host "Added $dir to your PATH (new terminals will see it)."
}

if ($env:RESKIN_APPLY -eq "1") {
    & (Join-Path $dir "reskin.exe") apply -r
} else {
    Write-Host ""
    Write-Host "Next: reskin apply -r      (the Glass theme; -r restarts Spotify)"
    Write-Host "Undo: reskin restore -r    (Spotify's original look)"
}
