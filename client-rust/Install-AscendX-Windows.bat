@echo off
if exist "%~dp0setup-files\launch-silent.vbs" (
  wscript.exe //nologo "%~dp0setup-files\launch-silent.vbs"
) else (
  wscript.exe //nologo "%~dp0installer\launch-silent.vbs"
)
exit /b 0
