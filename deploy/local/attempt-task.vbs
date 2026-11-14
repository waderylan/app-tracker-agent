Option Explicit
Dim mode, files, shell, launcher, command, runName, pattern
If WScript.Arguments.Count < 1 Or WScript.Arguments.Count > 2 Then WScript.Quit 2
runName = "v1"
If WScript.Arguments.Count = 2 Then runName = WScript.Arguments(1)
Set pattern = New RegExp
pattern.Pattern = "^v[1-9][0-9]*$"
If Not pattern.Test(runName) Then WScript.Quit 2
mode = WScript.Arguments(0)
Select Case mode
  Case "live", "observe", "restart", "prepare", "supervise"
  Case Else: WScript.Quit 2
End Select
Set files = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
launcher = files.BuildPath(files.GetParentFolderName(WScript.ScriptFullName), "attempt-task.ps1")
command = """" & shell.ExpandEnvironmentStrings("%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe") & """ -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File """ & launcher & """ -Mode " & mode & " -RunName " & runName
WScript.Quit shell.Run(command, 0, True)
