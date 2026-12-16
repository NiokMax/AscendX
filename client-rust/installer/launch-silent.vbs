Set fso = CreateObject("Scripting.FileSystemObject")
Set shell = CreateObject("WScript.Shell")
scriptDir = fso.GetParentFolderName(WScript.ScriptFullName)
ps1Path = fso.BuildPath(scriptDir, "install-windows.ps1")
cmd = "powershell.exe -NoProfile -WindowStyle Hidden -STA -ExecutionPolicy Bypass -File """ & ps1Path & """"
shell.Run cmd, 0, False
