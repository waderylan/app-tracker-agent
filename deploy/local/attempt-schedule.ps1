param([Parameter(Mandatory=$true)][datetime]$FirstRun, [Parameter(Mandatory=$true)][datetime]$FirstRestart,[ValidatePattern('^v[1-9][0-9]*$')][string]$RunName='v1')
$ErrorActionPreference = 'Stop'
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$taskShell = Join-Path $env:WINDIR 'System32\wscript.exe'
$launcher = Join-Path $PSScriptRoot 'attempt-task.vbs'
$principal = New-ScheduledTaskPrincipal -UserId ([System.Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
foreach ($mode in @('live', 'observe', 'restart', 'prepare')) {
  $action = New-ScheduledTaskAction -Execute $taskShell -Argument "//B //Nologo `"$launcher`" $mode $RunName" -WorkingDirectory $repo
  if ($mode -eq 'live') {
    $trigger = @(New-ScheduledTaskTrigger -Once -At $FirstRun; New-ScheduledTaskTrigger -AtLogOn -User $principal.UserId)
    $limit = New-TimeSpan -Hours 50
  } elseif ($mode -eq 'observe') {
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddSeconds(15) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Hours 72)
    $limit = New-TimeSpan -Minutes 4
  } elseif ($mode -eq 'restart') {
    if ($FirstRestart.Minute -ne 45 -or $FirstRestart.Hour % 3 -ne 2) { throw 'Restart must fall at a documented report-safe hour and :45' }
    $trigger = New-ScheduledTaskTrigger -Once -At $FirstRestart -RepetitionInterval (New-TimeSpan -Hours 3) -RepetitionDuration (New-TimeSpan -Hours 72)
    $limit = New-TimeSpan -Minutes 35
  } else {
    $trigger = New-ScheduledTaskTrigger -Once -At (Get-Date).AddSeconds(15)
    $limit = New-TimeSpan -Hours 12
  }
  $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit $limit -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName "A3-$RunName-$mode" -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description "CSCI 599 HW3 version-one operating attempt: $mode" -Force | Out-Null
}
Get-ScheduledTask -TaskName "A3-$RunName-*" | Select-Object TaskName, State
