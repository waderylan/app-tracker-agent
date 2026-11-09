# Installs or removes the 3-hour planned-restart schedule (PRODUCT_SPEC 12.3, A29) as a Windows
# scheduled task on this laptop. The task runs deploy/local/planned-restart.ts, which records
# each restart in evidence/48h-run/planned-restarts.jsonl.
#
#   powershell deploy/local/restart-schedule.ps1 -Install -FirstRun '2026-11-11T20:45:00'
#   powershell deploy/local/restart-schedule.ps1 -Remove
#
# Report jobs act at 07:30, 07:45, 08:15, 18:30, 18:45 and 19:15 Pacific. A 3-hour cadence keeps
# 20 minutes clear of all six only when restarts fall at 02:45, 05:45, 08:45, 11:45, 14:45,
# 17:45, 20:45 and 23:45 local time, so -FirstRun must be one of those times.
param(
  [switch]$Install,
  [switch]$Remove,
  [datetime]$FirstRun
)
$name = 'A3-planned-restart'
if ($Remove) { Unregister-ScheduledTask -TaskName $name -Confirm:$false; return }
if (-not $Install -or -not $FirstRun) { throw 'Use -Install -FirstRun <local time> or -Remove' }
$repo = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$node = (Get-Command node).Source
$action = New-ScheduledTaskAction -Execute $node -Argument 'deploy/local/planned-restart.ts --note scheduled' -WorkingDirectory $repo
$trigger = New-ScheduledTaskTrigger -Once -At $FirstRun -RepetitionInterval (New-TimeSpan -Hours 3)
$settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 40)
Register-ScheduledTask -TaskName $name -Action $action -Trigger $trigger -Settings $settings -Description 'Clean restart of the HW3 cloud instance every 3 hours' | Out-Null
Get-ScheduledTask -TaskName $name | Select-Object TaskName, State
