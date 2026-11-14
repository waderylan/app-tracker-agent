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
$child = [System.Diagnostics.Process]::Start($processInfo)
try {
  $child.WaitForExit()
  exit $child.ExitCode
} finally {
  $child.Dispose()
}
