param([switch]$Install,[switch]$ArmEnd)
$ErrorActionPreference='Stop'
$repo=(Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$window=Get-Content -LiteralPath (Join-Path $repo 'evidence/48h-run/v2/window.json') -Raw | ConvertFrom-Json
if ($Install) {
  if ($window.actual_start) { throw 'Install controls before recording the start; existing bounds are immutable' }
  $private=Join-Path $repo 'scratch/run-v2/tasks-before-unattended'
  New-Item -ItemType Directory -Path $private -Force | Out-Null
  foreach($task in Get-ScheduledTask -TaskName 'A3-v2-*') {
    Export-ScheduledTask -TaskName $task.TaskName | Set-Content -LiteralPath (Join-Path $private ($task.TaskName+'.xml')) -Encoding UTF8
  }
  $principal=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
  $action=New-ScheduledTaskAction -Execute (Join-Path $env:WINDIR 'System32/wscript.exe') -Argument ('//B //Nologo "'+(Join-Path $PSScriptRoot 'attempt-task.vbs')+'" supervise v2') -WorkingDirectory $repo
  $trigger=@(New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(2) -RepetitionInterval (New-TimeSpan -Minutes 2) -RepetitionDuration (New-TimeSpan -Days 7);New-ScheduledTaskTrigger -AtLogOn -User $principal.UserId)
  $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 50) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  Register-ScheduledTask -TaskName 'A3-v2-supervise' -Action $action -Trigger $trigger -Settings $settings -Principal $principal -Description 'V2 same-window monitor, recovery and bounded closeout; no chat dependency' -Force | Out-Null
  # An exited live task resumes from its existing state. IgnoreNew prevents overlap.
  $live=Get-ScheduledTask -TaskName 'A3-v2-live'
  $liveTriggers=@(New-ScheduledTaskTrigger -Once -At (Get-Date).AddMinutes(5) -RepetitionInterval (New-TimeSpan -Minutes 5) -RepetitionDuration (New-TimeSpan -Days 3);New-ScheduledTaskTrigger -AtLogOn -User $principal.UserId)
  Set-ScheduledTask -TaskName $live.TaskName -Trigger $liveTriggers | Out-Null
  # The controller owns observation and closeout. Keep existing restart triggers unchanged.
  Disable-ScheduledTask -TaskName 'A3-v2-observe' | Out-Null
  Disable-ScheduledTask -TaskName 'A3-v2-prepare' | Out-Null
  $restore=Get-ScheduledTask -TaskName 'A3-v2-restore-readiness' -ErrorAction SilentlyContinue
  if ($restore) { Disable-ScheduledTask -TaskName $restore.TaskName | Out-Null }
}
if ($ArmEnd) {
  $baseline=Get-Content -LiteralPath (Join-Path $repo 'evidence/48h-run/v2/run-baseline.json') -Raw | ConvertFrom-Json
  if (!$window.actual_start -or $window.actual_start -ne $baseline.actual_start -or $window.planned_end -ne $baseline.planned_end) { throw 'Recorded bounds differ from the baseline' }
  $end=[datetimeoffset]::Parse($window.planned_end)
  if (($end-[datetimeoffset]::Parse($window.actual_start)).TotalHours -ne 48) { throw 'End must remain exactly 48 hours after actual start' }
  $principal=New-ScheduledTaskPrincipal -UserId ([Security.Principal.WindowsIdentity]::GetCurrent().Name) -LogonType Interactive -RunLevel Limited
  $action=New-ScheduledTaskAction -Execute (Join-Path $env:WINDIR 'System32/wscript.exe') -Argument ('//B //Nologo "'+(Join-Path $PSScriptRoot 'attempt-task.vbs')+'" supervise v2') -WorkingDirectory $repo
  $settings=New-ScheduledTaskSettingsSet -StartWhenAvailable -MultipleInstances IgnoreNew -ExecutionTimeLimit (New-TimeSpan -Minutes 50) -AllowStartIfOnBatteries -DontStopIfGoingOnBatteries
  # Scheduler truncates fractional seconds. Wake just after the cutoff without changing the recorded end.
  $wake=$end.AddMilliseconds(1000-$end.Millisecond)
  Register-ScheduledTask -TaskName 'A3-v2-closeout' -Action $action -Trigger (New-ScheduledTaskTrigger -Once -At $wake.LocalDateTime) -Settings $settings -Principal $principal -Description 'V2 original fixed UTC end; bounded export and closeout, with supervisor retry' -Force | Out-Null
}
$rows=@(Get-ScheduledTask -TaskName 'A3-v2-*' | ForEach-Object {
  $info=Get-ScheduledTaskInfo -TaskName $_.TaskName
  @{task=$_.TaskName;state=[string]$_.State;enabled=$_.Settings.Enabled;overlap=[string]$_.Settings.MultipleInstances;limit=$_.Settings.ExecutionTimeLimit;last_result=$info.LastTaskResult;next_run=$(if($info.NextRunTime){$info.NextRunTime.ToString('o')}else{$null});actions=@($_.Actions | ForEach-Object {@{execute=$_.Execute;arguments=$_.Arguments;directory=$_.WorkingDirectory}});triggers=@($_.Triggers | ForEach-Object {@{start=$_.StartBoundary;interval=$_.Repetition.Interval;duration=$_.Repetition.Duration}})}
})
$result=@{checked_at=(Get-Date).ToUniversalTime().ToString('o');tasks=$rows;timezone=(Get-TimeZone).Id;note='Owner authorized unattended v2; human grading checks remain unverified. Windows interactive principal requires this account to stay signed in.'}
$file=Join-Path $repo ('evidence/48h-run/v2/schedule-'+(Get-Date -Format yyyyMMddHHmmss)+'.json')
[IO.File]::WriteAllText($file,($result | ConvertTo-Json -Depth 9)+"`n",(New-Object Text.UTF8Encoding $false))
$rows | ForEach-Object {[pscustomobject]@{task=$_.task;state=$_.state;enabled=$_.enabled;last_result=$_.last_result}} | Format-Table
