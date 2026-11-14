param([Parameter(Mandatory=$true)][ValidateSet('live','observe','restart','prepare','supervise')][string]$Mode,[ValidatePattern('^v[1-9][0-9]*$')][string]$RunName='v1')
$ErrorActionPreference = 'Stop'
$processInfo = New-Object System.Diagnostics.ProcessStartInfo
$processInfo.FileName = (Get-Command node -ErrorAction Stop).Source
if ($Mode -eq 'supervise') {
  if ($RunName -ne 'v2') { throw 'Unattended controller is scoped to v2' }
  $processInfo.Arguments = 'deploy/local/attempt-supervise.ts --run v2'
} else { $processInfo.Arguments = "deploy/local/attempt.ts $Mode --run $RunName" }
$processInfo.WorkingDirectory = (Resolve-Path (Join-Path $PSScriptRoot '..\..')).Path
$processInfo.UseShellExecute = $false
$processInfo.CreateNoWindow = $true
$processInfo.RedirectStandardOutput = $true
$processInfo.RedirectStandardError = $true
$logs=Join-Path $processInfo.WorkingDirectory ("scratch/run-$RunName/task-output")
[IO.Directory]::CreateDirectory($logs) | Out-Null
$stamp=(Get-Date).ToUniversalTime().ToString('yyyyMMddTHHmmssfff')+'-'+[guid]::NewGuid().ToString('N')+'-'+$Mode
$stdoutFile=[IO.File]::Create((Join-Path $logs ($stamp+'.stdout.log')))
$stderrFile=[IO.File]::Create((Join-Path $logs ($stamp+'.stderr.log')))
$processInfo.EnvironmentVariables['A3_PROCESS_LOG_DIR']=Join-Path $processInfo.WorkingDirectory ("scratch/run-$RunName/process-failures")
$child = [System.Diagnostics.Process]::Start($processInfo)
try {
  $stdoutCopy=$child.StandardOutput.BaseStream.CopyToAsync($stdoutFile)
  $stderrCopy=$child.StandardError.BaseStream.CopyToAsync($stderrFile)
  $child.WaitForExit()
  $stdoutCopy.Wait()
  $stderrCopy.Wait()
  exit $child.ExitCode
} finally {
  $stdoutFile.Dispose()
  $stderrFile.Dispose()
  $child.Dispose()
}
