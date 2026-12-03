# Shadow popup: the System banner alone, bottom-right, over other apps (no Windows toast frame).
# Called by mods/shadow-toast when Herdr is not the active window.
#   shadow-popup.ps1 -Image <png> -Link <herdr-shadow://...> [-Seconds 6] [-Alarm]
# Left click: open the link (raise Herdr, focus the agent). Right click: close.
# The mouse over the popup keeps it open. It never takes the keyboard focus.
# Up to 4 popups stack upward (one named mutex for each slot).
param(
  [Parameter(Mandatory)] [string]$Image,
  [string]$Link = "herdr-shadow://open",
  [int]$Seconds = 6,
  [switch]$Alarm
)
$ErrorActionPreference = "Stop"
if ($Link -notmatch '^herdr-shadow://(open|focus/[A-Za-z0-9_-]{1,64})$') { $Link = "herdr-shadow://open" }
if (-not (Test-Path -LiteralPath $Image)) { exit 2 }

Add-Type -AssemblyName System.Windows.Forms, System.Drawing
Add-Type -WarningAction SilentlyContinue -ReferencedAssemblies System.Windows.Forms, System.Drawing -TypeDefinition @"
public class ShadowPopupForm : System.Windows.Forms.Form {
  protected override bool ShowWithoutActivation { get { return true; } }
  protected override System.Windows.Forms.CreateParams CreateParams {
    get {
      var cp = base.CreateParams;
      cp.ExStyle |= 0x08000000 | 0x00000080 | 0x00000008; // NOACTIVATE | TOOLWINDOW | TOPMOST
      return cp;
    }
  }
}
"@

# Take the first free slot.
$slot = -1; $mutex = $null
for ($i = 0; $i -lt 4 -and $slot -lt 0; $i++) {
  $m = New-Object System.Threading.Mutex($false, "HerdrShadowPopup$i")
  if ($m.WaitOne(0)) { $slot = $i; $mutex = $m } else { $m.Dispose() }
}
if ($slot -lt 0) { $slot = 3 }

$img = [System.Drawing.Image]::FromFile($Image)
$w = [int]($img.Width / 2); $h = [int]($img.Height / 2)
$f = New-Object ShadowPopupForm
$f.FormBorderStyle = "None"; $f.ShowInTaskbar = $false; $f.TopMost = $true; $f.StartPosition = "Manual"
$f.BackColor = [System.Drawing.Color]::FromArgb(14, 4, 32)
$f.Size = New-Object System.Drawing.Size($w, $h)
$wa = [System.Windows.Forms.Screen]::PrimaryScreen.WorkingArea
$f.Location = New-Object System.Drawing.Point(($wa.Right - $w - 12), ($wa.Bottom - ($h + 8) * ($slot + 1) - 4))
$f.Opacity = 0

$pb = New-Object System.Windows.Forms.PictureBox
$pb.Dock = "Fill"; $pb.SizeMode = "Zoom"; $pb.Image = $img; $pb.Cursor = [System.Windows.Forms.Cursors]::Hand
$f.Controls.Add($pb)

$script:left = $Seconds * 1000
$script:closing = $false
$timer = New-Object System.Windows.Forms.Timer
$timer.Interval = 30
$timer.Add_Tick({
  if ($script:closing) {
    $f.Opacity -= 0.12
    if ($f.Opacity -le 0) { $timer.Stop(); $f.Close() }
    return
  }
  if ($f.Opacity -lt 1) { $f.Opacity = [Math]::Min([double]1.0, [double]($f.Opacity + 0.15)) }
  $inside = $f.Bounds.Contains([System.Windows.Forms.Cursor]::Position)
  if (-not $inside) { $script:left -= $timer.Interval }
  if ($script:left -le 0) { $script:closing = $true }
})
$pb.Add_MouseUp({
  param($s, $e)
  if ($e.Button -eq [System.Windows.Forms.MouseButtons]::Left) { try { Start-Process $Link } catch {} }
  $script:closing = $true
})
$f.Add_Shown({
  $timer.Start()
  $wav = if ($Alarm) { "Windows Notify Calendar.wav" } else { "Windows Notify System Generic.wav" }
  try { (New-Object System.Media.SoundPlayer (Join-Path $env:WINDIR "Media\$wav")).Play() } catch {}
})

[System.Windows.Forms.Application]::Run($f)
$img.Dispose()
if ($mutex) { $mutex.ReleaseMutex(); $mutex.Dispose() }
