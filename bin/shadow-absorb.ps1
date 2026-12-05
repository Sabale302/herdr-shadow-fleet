# Shows the "[ ABSORBED ]" System window in Herdr when one skill is merged into another.
#   powershell -NoProfile -File shadow-absorb.ps1 -From /wiki -Into sage
# Writes events/absorb.json in the Herdr app folder ($env:HERDR_APP_HOME, else ~/.config/herdr-app).
# mods/shadow-vitals watches that folder and opens mods/shadow-absorb once per event id.
# An event older than 60 s is skipped, so a merge done while Herdr was closed does not play later.
param(
  [Parameter(Mandatory = $true)][string]$From,
  [Parameter(Mandatory = $true)][string]$Into
)

# Git Bash (MSYS) turns an argument like /wiki into C:/Program Files/Git/wiki before this script
# sees it. Undo that: keep only what follows the Git folder, with its leading slash.
function Restore-MsysName([string]$name) {
  if ($name -match '^[A-Za-z]:[\\/].*[\\/]Git[\\/](.+)$') { return "/" + ($Matches[1] -replace '\\', '/') }
  return $name
}
$From = Restore-MsysName $From
$Into = Restore-MsysName $Into

$appHome =if ($env:HERDR_APP_HOME) { $env:HERDR_APP_HOME } else { Join-Path $env:USERPROFILE ".config\herdr-app" }
$dir = Join-Path $appHome "events"
New-Item -ItemType Directory -Force -Path $dir | Out-Null

$ev = [ordered]@{
  id   = [guid]::NewGuid().ToString("N").Substring(0, 12)
  from = $From
  into = $Into
  at   = [DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
}
$json = $ev | ConvertTo-Json -Compress

# Write a temp file, then move it in place: the watcher never reads half a file.
$tmp = Join-Path $dir ".absorb.json.tmp"
[System.IO.File]::WriteAllText($tmp, $json, (New-Object System.Text.UTF8Encoding $false))
Move-Item -Force -Path $tmp -Destination (Join-Path $dir "absorb.json")
Write-Output $json
