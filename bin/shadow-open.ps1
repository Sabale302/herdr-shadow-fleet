# Opens the agent of a clicked Windows toast (posted by mods/shadow-toast).
# Windows runs this for links like  herdr-shadow://focus/t24  (scheme registered in
# HKCU\Software\Classes\herdr-shadow). Brings the Herdr window to the front, then focuses
# the agent's terminal.
param([string]$Url = "")

$app = Join-Path $env:LOCALAPPDATA "Programs\herdr-app\herdr-app.exe"

# Show the window (no arguments: opens it, or raises the open one).
Start-Process -FilePath $app

# Only plain terminal ids: the link comes from outside the app.
if ($Url -match '^herdr-shadow://focus/([A-Za-z0-9_-]{1,64})/?$') {
  $terminal = $Matches[1]
  Start-Sleep -Milliseconds 300
  # Flag form: Windows PowerShell 5.1 drops the quotes inside a JSON argument.
  & $app do agent.focus --terminal $terminal | Out-Null
}
