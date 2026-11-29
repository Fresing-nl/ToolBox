; Fresing ToolBox – additions to electron-builder's Windows installer (tasks 0004, 0012). Windows only.
; Texts come from app/lang/en.json through texts.nsh, written by tools/installer-texts.js before each build.
!include "${BUILD_RESOURCES_DIR}\texts.nsh"

; The first screen says what Windows showed before it, and why (the installer is not signed).
!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "${TOOLBOX_WELCOME_TITLE}"
  !define MUI_WELCOMEPAGE_TEXT "${TOOLBOX_WELCOME_TEXT}"
  !insertmacro MUI_PAGE_WELCOME
!macroend

; "Start with Windows" is on after a fresh install. The value's name is the one app/autostart.js uses. Once the app
; has run it has a settings file and alone owns the switch: a new installer run over it (an update by hand) leaves
; the user's choice alone. (electron-builder's ${isUpdated} is only set by electron-updater, which we do not use.)
; The same "never ran here" leaves a marker for the pinning guide (app/pin-guide.js): the app's first start by the
; user shows how to put its icon next to the clock, and removes the marker.
!macro customInstall
  ${IfNot} ${FileExists} "$APPDATA\Fresing ToolBox\settings.json"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "nl.fresing.toolbox" '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --autostart'
    CreateDirectory "$APPDATA\Fresing ToolBox"
    FileOpen $0 "$APPDATA\Fresing ToolBox\show-pin-guide" w
    FileClose $0
  ${EndIf}
!macroend

; A running Fresing ToolBox is closed without a question (task 0012), by the installer (an update by hand) and by
; the uninstaller. This replaces electron-builder's own check, which asks "Fresing ToolBox is running. Click OK to
; close it". It uses electron-builder's FIND_PROCESS and KILL_PROCESS (allowOnlyOneInstallerInstance.nsh): the
; processes started from $INSTDIR, through PowerShell, or through tasklist/taskkill for this user where PowerShell
; is blocked.
; 1. Ask it to quit as Quit in its menu does: a start with --quit hands that to the running copy and ends (app/main.js).
;    The app then removes its alive.json from the Toolbox folder (FORMAT.md 6.4) and ends.
; 2. Give it about 5 seconds.
; 3. Still running (hung, or a version before 0.2 that does not know --quit): stop it by force, up to three times.
; 4. Only if even that fails (it runs as administrator) is the user asked to close it, as electron-builder does; a
;    silent run then gives up.
!macro customCheckAppRunning
  Var /GLOBAL pid
  System::Call 'kernel32::GetCurrentProcessId() i .s'
  Pop $pid
  !insertmacro IS_POWERSHELL_AVAILABLE
  !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
  ${If} $R0 == 0
    DetailPrint "$(appClosing)"
    ${If} ${FileExists} "$INSTDIR\${APP_EXECUTABLE_FILENAME}"
      Exec '"$INSTDIR\${APP_EXECUTABLE_FILENAME}" --quit'
    ${EndIf}
    StrCpy $R1 0
    ${Do}
      Sleep 500
      IntOp $R1 $R1 + 1
      !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
      ${If} $R0 != 0
      ${OrIf} $R1 >= 8
        ${ExitDo}
      ${EndIf}
    ${Loop}
    ${If} $R0 == 0
      StrCpy $R1 0
      toolbox_kill:
        IntOp $R1 $R1 + 1
        !insertmacro KILL_PROCESS "${APP_EXECUTABLE_FILENAME}" 1
        Sleep 1000
        !insertmacro FIND_PROCESS "${APP_EXECUTABLE_FILENAME}" $R0
        ${If} $R0 == 0
          ${If} $R1 < 3
            Goto toolbox_kill
          ${EndIf}
          MessageBox MB_RETRYCANCEL|MB_ICONEXCLAMATION "$(appCannotBeClosed)" /SD IDCANCEL IDRETRY toolbox_kill
          SetErrorLevel 2                ; not a success: the app is still running
          Quit
        ${EndIf}
    ${EndIf}
  ${EndIf}
!macroend

; Uninstall (not an update): remove the Run value and what Task Manager may have written about it, and the copy of
; the installer electron-builder keeps for updates (%LOCALAPPDATA%\fresing-toolbox-updater). The install folder,
; Start-menu entry, the uninstall entry and the app's own data folder are removed by electron-builder's uninstaller
; (deleteAppDataOnUninstall in package.json). The app was closed before this (customCheckAppRunning).
!macro customUnInstall
  ${ifNot} ${isUpdated}
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "nl.fresing.toolbox"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run" "nl.fresing.toolbox"
    RMDir /r "$LOCALAPPDATA\fresing-toolbox-updater"
    !insertmacro toolboxRemoveRouterFolder
  ${endIf}
!macroend

; The router's own tool folder goes with it (FORMAT.md 2: a tool removed from the PC takes its tool folder with it):
; <Toolbox>\tools\nl.fresing.toolbox, and nothing else – never the Toolbox folder, tools\ or another tool's folder.
; <Toolbox> is where the app finds it (app/toolbox.js folderPath): TOOLBOX_HOME when set (a full path only), else
; Toolbox in the user's home folder (a relative TOOLBOX_HOME is not followed). Nothing is removed unless <Toolbox> holds toolbox-folder.json and the Toolbox
; folder, tools\ and the router's folder are each a plain folder: a link or junction anywhere on that way is left
; alone, as the app leaves it alone (app/folder.js). NSIS's RMDir /r goes INTO a junction or folder link and deletes
; what it points to (seen on GitHub's Windows machine, task 0012), so the router's folder is first walked without
; ever going into a link, and each link found is removed itself (RemoveDirectory / DeleteFile remove the link, not
; its target). Only when no link is left does RMDir /r remove the rest.
!macro toolboxRemoveRouterFolder
  ReadEnvStr $R6 TOOLBOX_HOME
  ${If} $R6 == ""
    StrCpy $R6 "$PROFILE\Toolbox"
  ${Else}
    ; As Node's path.resolve reads it: / is \ too, and a trailing \ is dropped (but not that of "X:\").
    StrCpy $R7 ""
    StrCpy $R8 0
    ${Do}
      StrCpy $R9 $R6 1 $R8
      ${If} $R9 == ""
        ${ExitDo}
      ${ElseIf} $R9 == "/"
        StrCpy $R9 "\"
      ${EndIf}
      StrCpy $R7 "$R7$R9"
      IntOp $R8 $R8 + 1
    ${Loop}
    StrCpy $R6 $R7
    ${Do}
      StrLen $R8 $R6
      StrCpy $R9 $R6 1 -1
      ${If} $R9 != "\"
      ${OrIf} $R8 <= 3
        ${ExitDo}
      ${EndIf}
      StrCpy $R6 $R6 -1
    ${Loop}
    StrCpy $R7 $R6 2 1                ; "X:\…" or "\\server\…"; anything else is not a full path
    StrCpy $R8 $R6 2
    ${IfNot} $R7 == ":\"
    ${AndIfNot} $R8 == "\\"
      StrCpy $R6 ""
    ${EndIf}
  ${EndIf}
  ${If} $R6 != ""
    !insertmacro toolboxPlainFolder "$R6" $R7
    ${If} $R7 == "yes"
      !insertmacro toolboxPlainFolder "$R6\tools" $R7
    ${EndIf}
    ${If} $R7 == "yes"
      !insertmacro toolboxPlainFolder "$R6\tools\nl.fresing.toolbox" $R7
    ${EndIf}
    ${If} $R7 == "yes"
    ${AndIf} ${FileExists} "$R6\toolbox-folder.json"
      DetailPrint "Removing $R6\tools\nl.fresing.toolbox"
      !insertmacro toolboxRemoveLinks "$R6\tools\nl.fresing.toolbox" $R7
      ${If} $R7 == "yes"
        RMDir /r "$R6\tools\nl.fresing.toolbox"
      ${Else}
        DetailPrint "A link in it could not be removed: the folder is left as it is"
      ${EndIf}
    ${EndIf}
  ${EndIf}
!macroend

; Walks _ROOT (a plain folder) and every plain folder in it, never into a link, junction or other reparse point,
; and removes each such link itself. _OUT = "yes" when none is left, "no" when one could not be removed.
; The folders still to walk wait on NSIS's stack above a marker, so nothing else on the stack is touched.
!macro toolboxRemoveLinks _ROOT _OUT
  StrCpy ${_OUT} "yes"
  Push "|toolbox-walk-end|"
  Push "${_ROOT}"
  ${Do}
    Pop $R0
    ${If} $R0 == "|toolbox-walk-end|"
      ${ExitDo}
    ${EndIf}
    ClearErrors
    FindFirst $R1 $R2 "$R0\*"
    ${Do}
      ${If} ${Errors}
      ${OrIf} $R2 == ""
        ${ExitDo}
      ${EndIf}
      ${If} $R2 != "."
      ${AndIf} $R2 != ".."
        System::Call 'kernel32::GetFileAttributesW(w "$R0\$R2") i .s'
        Pop $R3
        ${If} $R3 <> -1
          IntOp $R4 $R3 & 0x400        ; a reparse point: a junction, a link, a mounted folder
          IntOp $R5 $R3 & 0x10         ; a folder
          ${If} $R4 <> 0
            ${If} $R5 <> 0
              System::Call 'kernel32::RemoveDirectoryW(w "$R0\$R2") i .s'
            ${Else}
              System::Call 'kernel32::DeleteFileW(w "$R0\$R2") i .s'
            ${EndIf}
            Pop $R4
            System::Call 'kernel32::GetFileAttributesW(w "$R0\$R2") i .s'
            Pop $R3
            ${If} $R3 <> -1
              StrCpy ${_OUT} "no"
            ${EndIf}
          ${ElseIf} $R5 <> 0
            Push "$R0\$R2"
          ${EndIf}
        ${EndIf}
      ${EndIf}
      ClearErrors
      FindNext $R1 $R2
    ${Loop}
    FindClose $R1
  ${Loop}
!macroend

; _OUT = "yes" when _PATH is a folder that is not a link, junction or other reparse point; "no" otherwise (also when
; it is missing: GetFileAttributes then gives -1, which has every bit set).
!macro toolboxPlainFolder _PATH _OUT
  System::Call 'kernel32::GetFileAttributesW(w "${_PATH}") i .s'
  Pop ${_OUT}
  IntOp ${_OUT} ${_OUT} & 0x410       ; FILE_ATTRIBUTE_DIRECTORY 0x10 | FILE_ATTRIBUTE_REPARSE_POINT 0x400
  ${If} ${_OUT} = 16
    StrCpy ${_OUT} "yes"
  ${Else}
    StrCpy ${_OUT} "no"
  ${EndIf}
!macroend

; Always for the current user only: no "for all users" page, never administrator rights.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend
