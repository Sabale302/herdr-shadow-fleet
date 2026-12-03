# One snapshot of this machine for the shadow-vitals mod, as one JSON line.
$ErrorActionPreference = "SilentlyContinue"
$cpu = (Get-CimInstance Win32_Processor | Measure-Object LoadPercentage -Average).Average
$o = Get-CimInstance Win32_OperatingSystem
$top = Get-Process | Where-Object { $_.ProcessName -notin "Memory Compression","System","Idle","Registry" } | Sort-Object WorkingSet64 -Descending | Select-Object -First 1
# GPU: like Task Manager, the busiest engine type (3D, Copy, VideoDecode, ...) is the GPU load.
$gpu = 0
Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUEngine |
  Group-Object { ($_.Name -split "engtype_")[1] } |
  ForEach-Object { $s = ($_.Group | Measure-Object UtilizationPercentage -Sum).Sum; if ($s -gt $gpu) { $gpu = $s } }
$gm = Get-CimInstance Win32_PerfFormattedData_GPUPerformanceCounters_GPUAdapterMemory
$vc = Get-CimInstance Win32_VideoController | Select-Object -First 1
# Network: all adapters together, bytes per second.
$net = Get-CimInstance Win32_PerfFormattedData_Tcpip_NetworkInterface
[pscustomobject]@{
  cpu      = [int]$cpu
  memTotal = [int64]$o.TotalVisibleMemorySize * 1024
  memFree  = [int64]$o.FreePhysicalMemory * 1024
  gpu      = [int][Math]::Min(100, $gpu)
  gpuName  = [string]$vc.Name
  gpuDed   = [int64]($gm | Measure-Object DedicatedUsage -Sum).Sum
  gpuShr   = [int64]($gm | Measure-Object SharedUsage -Sum).Sum
  rx       = [int64]($net | Measure-Object BytesReceivedPersec -Sum).Sum
  tx       = [int64]($net | Measure-Object BytesSentPersec -Sum).Sum
  link     = [int64]($net | Measure-Object CurrentBandwidth -Maximum).Maximum
  boot     = $o.LastBootUpTime.ToString("o")
  procs    = [int]$o.NumberOfProcesses
  topName  = $top.ProcessName
  topMem   = [int64]$top.WorkingSet64
} | ConvertTo-Json -Compress
