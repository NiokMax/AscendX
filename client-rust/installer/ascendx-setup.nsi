Unicode True
SetCompressor /SOLID lzma

!include "MUI2.nsh"
!include "nsDialogs.nsh"
!include "LogicLib.nsh"

!define APP_NAME "AscendX Client"
!define APP_VERSION "0.9.5"
!define APP_PUBLISHER "AscendX Studio"
!define APP_EXE "ascendx-client.exe"

!ifndef EXE_PATH
  !define EXE_PATH "..\target\release\ascendx-client.exe"
!endif

Name "${APP_NAME} ${APP_VERSION}"
OutFile "AscendX-Client-Setup-Windows-x64.exe"
InstallDir "$LOCALAPPDATA\AscendX\Client"
InstallDirRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "InstallLocation"
RequestExecutionLevel user
ShowInstDetails show
ShowUninstDetails show

Var GameDataDir
Var GameDirInput
Var GameBrowseBtn
Var EscapedInstDir
Var EscapedGameDir

!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${APP_EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "Launch ${APP_NAME}"

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_COMPONENTS
!define MUI_DIRECTORYPAGE_TEXT_TOP "Choose the folder where the AscendX Launcher software will be installed. You can select another drive or folder with Browse."
!insertmacro MUI_PAGE_DIRECTORY
Page custom GameDirPageCreate GameDirPageLeave
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

; Escapes backslashes in $R0 -> $R1 for valid JSON paths
Function EscapeJsonPath
  Exch $R0
  Push $R1
  Push $R2
  Push $R3
  StrCpy $R1 ""
  StrCpy $R2 0
  loop:
    StrCpy $R3 $R0 1 $R2
    StrCmp $R3 "" done
    StrCmp $R3 "\" 0 +3
      StrCpy $R1 "$R1\\"
      Goto +2
    StrCpy $R1 "$R1$R3"
    IntOp $R2 $R2 + 1
    Goto loop
  done:
  StrCpy $R0 $R1
  Pop $R3
  Pop $R2
  Pop $R1
  Exch $R0
FunctionEnd

Function .onInit
  StrCpy $GameDataDir "$APPDATA\.ascendx-minecraft"
FunctionEnd

Function GameDirPageCreate
  !insertmacro MUI_HEADER_TEXT "Choose Minecraft Game & Mods Folder" "Select where AscendX installs Minecraft versions, libraries, assets, mods, and saves."
  nsDialogs::Create 1018
  Pop $0
  ${If} $0 == error
    Abort
  ${EndIf}

  ${NSD_CreateLabel} 0 8u 100% 28u "Choose where Minecraft game files, downloaded versions, Modrinth mods, and Java 21 runtime should be installed:"
  Pop $1

  ${NSD_CreateDirRequest} 0 42u 245u 14u "$GameDataDir"
  Pop $GameDirInput

  ${NSD_CreateBrowseButton} 250u 41u 48u 16u "Browse..."
  Pop $GameBrowseBtn
  ${NSD_OnClick} $GameBrowseBtn GameDirBrowse

  nsDialogs::Show
FunctionEnd

Function GameDirBrowse
  ${NSD_GetText} $GameDirInput $0
  nsDialogs::SelectFolderDialog "Select Minecraft Game Data Folder" "$0"
  Pop $1
  ${If} $1 != error
    ${NSD_SetText} $GameDirInput "$1"
  ${EndIf}
FunctionEnd

Function GameDirPageLeave
  ${NSD_GetText} $GameDirInput $GameDataDir
  ${If} $GameDataDir == ""
    StrCpy $GameDataDir "$APPDATA\.ascendx-minecraft"
  ${EndIf}
FunctionEnd

Section "AscendX Launcher Core (Required)" SecMain
  SectionIn RO
  SetOutPath "$INSTDIR"
  File "/oname=${APP_EXE}" "${EXE_PATH}"

  CreateDirectory "$GameDataDir"
  CreateDirectory "$GameDataDir\mods"
  CreateDirectory "$GameDataDir\instances"
  CreateDirectory "$GameDataDir\versions"
  CreateDirectory "$GameDataDir\assets"

  Push "$INSTDIR"
  Call EscapeJsonPath
  Pop $EscapedInstDir

  Push "$GameDataDir"
  Call EscapeJsonPath
  Pop $EscapedGameDir

  FileOpen $0 "$INSTDIR\install-paths.json" w
  FileWrite $0 '{"launcher_dir":"$EscapedInstDir","game_data_dir":"$EscapedGameDir"}'
  FileClose $0

  ; Import web-exported profile if user saved ascendx-profile.json in Downloads
  IfFileExists "$PROFILE\Downloads\ascendx-profile.json" 0 +4
    CreateDirectory "$LOCALAPPDATA\AscendXClient\data"
    CopyFiles /SILENT "$PROFILE\Downloads\ascendx-profile.json" "$LOCALAPPDATA\AscendXClient\data\ascendx-profile.json"
    DetailPrint "Imported ascendx-profile.json from Downloads."

  WriteUninstaller "$INSTDIR\Uninstall.exe"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "DisplayName" "${APP_NAME}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "DisplayVersion" "${APP_VERSION}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "Publisher" "${APP_PUBLISHER}"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
SectionEnd

Section "Eclipse Temurin Java 21 Runtime" SecJava
  DetailPrint "Checking / installing Eclipse Temurin Java 21 into $GameDataDir\runtime\java-21..."
  nsExec::ExecToLog 'powershell -NoProfile -ExecutionPolicy Bypass -Command "if (!(Test-Path \"$GameDataDir\runtime\java-21\bin\java.exe\")) { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12; Invoke-WebRequest -Uri \"https://api.adoptium.net/v3/binary/latest/21/ga/windows/x64/jre/hotspot/normal/eclipse\" -OutFile \"$TEMP\ax-jre21.zip\"; Expand-Archive -Path \"$TEMP\ax-jre21.zip\" -DestinationPath \"$TEMP\ax-jre-ex\" -Force; $top = Get-ChildItem \"$TEMP\ax-jre-ex\" -Directory | Select-Object -First 1; New-Item -ItemType Directory -Path \"$GameDataDir\runtime\" -Force | Out-Null; Move-Item $top.FullName \"$GameDataDir\runtime\java-21\" -Force; Remove-Item \"$TEMP\ax-jre21.zip\",\"$TEMP\ax-jre-ex\" -Recurse -Force }"'
SectionEnd

Section "Desktop Shortcut" SecDesktop
  SetOutPath "$INSTDIR"
  CreateShortcut "$DESKTOP\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}"
SectionEnd

Section "Start Menu Shortcuts" SecStartMenu
  SetOutPath "$INSTDIR"
  CreateDirectory "$SMPROGRAMS\AscendX"
  CreateShortcut "$SMPROGRAMS\AscendX\${APP_NAME}.lnk" "$INSTDIR\${APP_EXE}"
  CreateShortcut "$SMPROGRAMS\AscendX\Uninstall ${APP_NAME}.lnk" "$INSTDIR\Uninstall.exe"
SectionEnd

!insertmacro MUI_FUNCTION_DESCRIPTION_BEGIN
  !insertmacro MUI_DESCRIPTION_TEXT ${SecMain} "Installs the AscendX Rust desktop launcher and configures your chosen Launcher & Game folders."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecJava} "Downloads and configures Eclipse Temurin Java 21 inside your Game Folder so Minecraft launches automatically."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecDesktop} "Adds an AscendX Client shortcut to your Desktop."
  !insertmacro MUI_DESCRIPTION_TEXT ${SecStartMenu} "Adds AscendX Client and Uninstaller shortcuts to your Start Menu."
!insertmacro MUI_FUNCTION_DESCRIPTION_END

Section "Uninstall"
  Delete "$INSTDIR\${APP_EXE}"
  Delete "$INSTDIR\install-paths.json"
  Delete "$INSTDIR\Uninstall.exe"
  RMDir "$INSTDIR"
  Delete "$DESKTOP\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\AscendX\${APP_NAME}.lnk"
  Delete "$SMPROGRAMS\AscendX\Uninstall ${APP_NAME}.lnk"
  RMDir "$SMPROGRAMS\AscendX"
  DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\AscendXClient"
SectionEnd
