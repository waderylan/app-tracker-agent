param([Parameter(Mandatory=$true)][ValidateSet('live','observe','restart','prepare')][string]$Mode,[ValidatePattern('^v[1-9][0-9]*$')][string]$RunName='v1')
$ErrorActionPreference = 'Stop'
$processInfo = New-Object System.Diagnostics.ProcessStartInfo
$processInfo.FileName = (Get-Command node -ErrorAction Stop).Source
$processInfo.Arguments = "deploy/local/attempt.ts $Mode --run $RunName"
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
