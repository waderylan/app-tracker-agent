param([ValidateSet('Check','Prepare','Hold','Restore')][string]$Action='Check', [string]$StateFile)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
if (!$StateFile) { $StateFile=Join-Path $repo 'scratch/run-readiness/settings.json' }
$StateFile=[IO.Path]::GetFullPath($StateFile)
function Save-State($value) {
  New-Item -ItemType Directory -Path (Split-Path -Parent $StateFile) -Force | Out-Null
  $value | ConvertTo-Json -Depth 8 | Set-Content -LiteralPath $StateFile -Encoding UTF8
}
function Power-Value($setting) {
  $text=(& powercfg /query SCHEME_CURRENT SUB_SLEEP $setting) -join "`n"
  if ($LASTEXITCODE -ne 0 -or $text -notmatch 'Current AC Power Setting Index:\s*0x([0-9a-fA-F]+)') { throw 'Cannot read current AC sleep setting' }
  return [Convert]::ToInt32($Matches[1],16)
}
if ($Action -eq 'Hold') {
  Add-Type -TypeDefinition 'using System.Runtime.InteropServices; public static class A3Awake { [DllImport("kernel32.dll")] public static extern uint SetThreadExecutionState(uint state); }'
  try {
    if ([A3Awake]::SetThreadExecutionState([uint32]2147483649) -eq 0) { throw 'Windows rejected keep-awake request' }
    while ($true) { Start-Sleep -Seconds 30 }
  } finally { [void][A3Awake]::SetThreadExecutionState([uint32]2147483648) }
  exit
}
if ($Action -eq 'Prepare') {
  if (Test-Path -LiteralPath $StateFile) { throw 'Saved readiness settings already exist; restore or inspect them first' }
  $scheme=((& powercfg /getactivescheme) -join ' ' | Select-String '[0-9a-fA-F-]{36}').Matches.Value
  $state=@{saved_at=(Get-Date).ToUniversalTime().ToString('o');scheme=$scheme;standby_ac=(Power-Value STANDBYIDLE);hibernate_ac=(Power-Value HIBERNATEIDLE)}
  Save-State $state
  & powercfg /change standby-timeout-ac 0
  if ($LASTEXITCODE -ne 0) { throw 'Sleep setting failed; original values remain saved' }
  & powercfg /change hibernate-timeout-ac 0
  if ($LASTEXITCODE -ne 0) { throw 'Hibernate setting failed; original values remain saved' }
  $hold=Start-Process powershell -WindowStyle Hidden -PassThru -ArgumentList @('-NoProfile','-File',('"'+$PSCommandPath+'"'),'-Action','Hold')
  $state.hold_pid=$hold.Id;$state.hold_started=$hold.StartTime.ToUniversalTime().ToString('o');Save-State $state
}
if ($Action -eq 'Restore') {
  $state=Get-Content -LiteralPath $StateFile -Raw | ConvertFrom-Json
  if ($state.hold_pid) {
    $hold=Get-Process -Id $state.hold_pid -ErrorAction SilentlyContinue
    if ($hold -and $hold.StartTime.ToUniversalTime().ToString('o') -eq $state.hold_started) { Stop-Process -Id $hold.Id }
  }
  & powercfg /setacvalueindex $state.scheme SUB_SLEEP STANDBYIDLE $state.standby_ac
  if ($LASTEXITCODE -ne 0) { throw 'Sleep restoration failed' }
  & powercfg /setacvalueindex $state.scheme SUB_SLEEP HIBERNATEIDLE $state.hibernate_ac
  if ($LASTEXITCODE -ne 0) { throw 'Hibernate restoration failed' }
  $active=((& powercfg /getactivescheme) -join ' ')
  if ($active.Contains($state.scheme)) { & powercfg /setactive $state.scheme }
  Move-Item -LiteralPath $StateFile -Destination ($StateFile+'.restored-'+(Get-Date -Format yyyyMMddHHmmss))
}
$power=Get-CimInstance -Namespace root/wmi -ClassName BatteryStatus -ErrorAction SilentlyContinue | Select-Object -First 1
$reboot=@('HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\Component Based Servicing\RebootPending','HKLM:\SOFTWARE\Microsoft\Windows\CurrentVersion\WindowsUpdate\Auto Update\RebootRequired') | Where-Object { Test-Path -LiteralPath $_ }
$workers=Get-CimInstance Win32_Process -Filter "Name = 'node.exe'" | Where-Object { $_.CommandLine -like '*run-window.ts*' -or $_.CommandLine -like '*simulator*live*' } | ForEach-Object { @{pid=$_.ProcessId;parent_pid=$_.ParentProcessId;created=$_.CreationDate.ToUniversalTime().ToString('o');role=$(if ($_.CommandLine -like '*run-window.ts*') {'supervisor'} else {'simulator'})} }
@{checked_at=(Get-Date).ToUniversalTime().ToString('o');ac_power=($power.PowerOnline -eq $true);standby_ac_seconds=(Power-Value STANDBYIDLE);hibernate_ac_seconds=(Power-Value HIBERNATEIDLE);pending_reboot=(@($reboot).Count -gt 0);workers=@($workers);settings_saved=(Test-Path -LiteralPath $StateFile);requires_owner='Finish pending Windows updates/reboots before admission; keep lid open and network connected. Check cursor progress separately. No update service is disabled.'} | ConvertTo-Json -Depth 6
