Option Explicit
Dim mode, files, shell, launcher, command
If WScript.Arguments.Count <> 1 Then WScript.Quit 2
mode = WScript.Arguments(0)
Select Case mode
  Case "live", "observe", "restart", "prepare"
  Case Else: WScript.Quit 2
End Select
Set files = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
launcher = files.BuildPath(files.GetParentFolderName(WScript.ScriptFullName), "attempt-task.ps1")
command = """" & shell.ExpandEnvironmentStrings("%SystemRoot%\System32\WindowsPowerShell\v1.0\powershell.exe") & """ -NoProfile -NonInteractive -WindowStyle Hidden -ExecutionPolicy Bypass -File """ & launcher & """ -Mode " & mode
WScript.Quit shell.Run(command, 0, True)
