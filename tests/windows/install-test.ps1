# Fresing ToolBox – the install test on GitHub's Windows machine (tasks 0004, 0005, 0012, 0014). Windows only.
# Installs the built installer without questions (/S), checks what it installed, starts the app as Windows would at
# login, starts it a second time, shows the pinning guide once, closes it with --quit, runs the app tests against the
# installed app, installs again over the running app, uninstalls it while it runs and checks that nothing is left
# behind but the shared Toolbox folder (and another tool's folder in it); then once more with a linked tools folder,
# which the uninstaller must leave alone. The window (task 0014): its tests against the installed app, and the web
# tools' storage (a made-up house in a stand-in tool and in House Planner at its real address) found again after an
# uninstall and a new install. Ends with the number of failed checks as its exit code.
$ErrorActionPreference = 'Stop'
$started = Get-Date
$root = Resolve-Path (Join-Path $PSScriptRoot '..\..')
$setup = Get-ChildItem (Join-Path $root 'dist\Fresing-ToolBox-Setup-*.exe') | Select-Object -First 1
$installDir = Join-Path $env:LOCALAPPDATA 'Programs\Fresing ToolBox'
$exe = Join-Path $installDir 'Fresing ToolBox.exe'
$uninstaller = Join-Path $installDir 'Uninstall Fresing ToolBox.exe'
$startMenuLink = Join-Path ([Environment]::GetFolderPath('Programs')) 'Fresing ToolBox.lnk'
$runKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'
$approvedKey = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\StartupApproved\Run'
$runName = 'nl.fresing.toolbox'
$appData = Join-Path $env:APPDATA 'Fresing ToolBox'
$status = Join-Path $env:RUNNER_TEMP 'toolbox-status.json'
$toolbox = Join-Path $env:USERPROFILE 'Toolbox'
$routerFolder = Join-Path $toolbox 'tools\nl.fresing.toolbox'
$guideMarker = Join-Path $appData 'show-pin-guide'
$toolsData = Join-Path $env:LOCALAPPDATA 'Fresing ToolBox tools'     # the web tools' storage (task 0014)
$script:failed = 0

function Check([bool]$ok, [string]$what) {
  if ($ok) { Write-Host "ok    $what" } else { Write-Host "FAIL  $what"; $script:failed++ }
}

function RegValue([string]$key, [string]$name) {
  $item = Get-ItemProperty -Path $key -Name $name -ErrorAction SilentlyContinue
  if ($item) { return $item.$name } else { return $null }
}

function UninstallEntries([string]$hive) {
  Get-ChildItem "$($hive):\Software\Microsoft\Windows\CurrentVersion\Uninstall" -ErrorAction SilentlyContinue |
    Where-Object { (Get-ItemProperty $_.PSPath -ErrorAction SilentlyContinue).DisplayName -like 'Fresing ToolBox*' }
}

function ReadStatus {
  # The app replaces the file by a rename; a read can meet it half-way: try again until it parses.
  for ($i = 0; $i -lt 20; $i++) {
    try { if (Test-Path $status) { return (Get-Content $status -Raw | ConvertFrom-Json) } } catch { }
    Start-Sleep -Milliseconds 100
  }
  return $null
}

function WaitStatus([scriptblock]$cond, [int]$seconds) {
  $end = (Get-Date).AddSeconds($seconds)
  do {
    $st = ReadStatus
    if ($st -and (& $cond $st)) { return $st }
    Start-Sleep -Milliseconds 250
  } while ((Get-Date) -lt $end)
  return $st
}

# Start the installed app with the status file, and wait for its tray icon.
function StartApp([string[]]$arguments) {
  Remove-Item $status -ErrorAction SilentlyContinue
  $env:FRESING_TOOLBOX_STATUS = $status
  if ($arguments) { $pr = Start-Process -FilePath $exe -ArgumentList $arguments -PassThru } else { $pr = Start-Process -FilePath $exe -PassThru }
  Remove-Item env:FRESING_TOOLBOX_STATUS
  $st = WaitStatus { param($st) $st.tray } 30
  return @($pr, $st)
}

# A start with --quit: asks the running copy to quit as Quit in its menu does (task 0012).
function QuitApp {
  $q = Start-Process -FilePath $exe -ArgumentList '--quit' -PassThru
  if (-not $q.WaitForExit(20000)) { return -1 }
  return $q.ExitCode
}

# Run the uninstaller as electron-builder runs an old one for an update: a copy outside the app folder, with
# _?=<app folder>, so it runs in this process's sight and its exit code is its own (the uninstaller started in place
# copies itself away and returns at once).
function Uninstall {
  $copy = Join-Path $env:RUNNER_TEMP 'toolbox-uninstaller.exe'
  Copy-Item $uninstaller $copy -Force
  $t0 = Get-Date
  $u = Start-Process -FilePath $copy -ArgumentList '/S', "_?=$installDir" -Wait -PassThru
  Write-Host "Uninstall took $([math]::Round(((Get-Date) - $t0).TotalSeconds, 1)) s"
  Remove-Item $copy -Force -ErrorAction SilentlyContinue
  # The uninstaller removes the app folder last: whatever is left of it (the folder itself) goes with a moment's wait.
  for ($i = 0; $i -lt 40 -and (Test-Path $installDir); $i++) { Start-Sleep -Milliseconds 250 }
  return $u.ExitCode
}

function MainProcesses {
  # Electron runs helper processes under the same name; the app itself is the one without --type=
  @(Get-CimInstance Win32_Process -Filter "Name = 'Fresing ToolBox.exe'" |
    Where-Object { $_.CommandLine -notmatch '--type=' })
}

# Everything an install could leave: folders, shortcuts, registry keys and values the current user can write.
function Snapshot {
  $out = @()
  foreach ($dir in @($env:LOCALAPPDATA, (Join-Path $env:LOCALAPPDATA 'Programs'), $env:APPDATA,
                     [Environment]::GetFolderPath('Programs'), [Environment]::GetFolderPath('Desktop'),
                     [Environment]::GetFolderPath('Startup'))) {
    if (Test-Path $dir) { Get-ChildItem -Force $dir | ForEach-Object { $out += "file: $($_.FullName)" } }
  }
  foreach ($key in @('HKCU:\Software', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall',
                     'HKCU:\Software\Classes\Applications', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\App Paths',
                     'HKCU:\Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts',
                     'HKCU:\Software\Classes', 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Notifications\Settings')) {
    Get-ChildItem $key -ErrorAction SilentlyContinue | ForEach-Object { $out += "key: $($_.Name)" }
  }
  foreach ($key in @($runKey, $approvedKey)) {
    $props = Get-ItemProperty $key -ErrorAction SilentlyContinue
    if ($props) {
      $props.PSObject.Properties | Where-Object { $_.Name -notlike 'PS*' } | ForEach-Object { $out += "value: $key\$($_.Name)" }
    }
  }
  # %LOCALAPPDATA%\Programs is Windows' own per-user programs folder: the installer asks Windows for it, which makes
  # it when missing (as on a fresh GitHub machine). It is not ours to remove.
  return @($out | Where-Object { $_ -ne "file: $(Join-Path $env:LOCALAPPDATA 'Programs')" })
}

Write-Host "Installer: $($setup.Name) ($([math]::Round($setup.Length / 1MB, 1)) MB)"
Check (-not (Test-Path $installDir)) 'not installed before the test'
Check (-not (Test-Path $toolbox)) 'no Toolbox folder before the test'
Check (-not (Test-Path $toolsData)) 'no storage of web tools before the test'
$before = Snapshot

# 1. Install, for this user only, without questions.
$t0 = Get-Date
$p = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -Wait -PassThru
Write-Host "Install took $([math]::Round(((Get-Date) - $t0).TotalSeconds, 1)) s"
Check ($p.ExitCode -eq 0) "the installer ends with 0 (got $($p.ExitCode))"
Check (Test-Path $exe) "the app is in the user's own app folder ($installDir)"
Check (Test-Path $uninstaller) 'the uninstaller is next to it'
Check (Test-Path $startMenuLink) 'a Start-menu entry "Fresing ToolBox"'
Check (-not (Test-Path (Join-Path ([Environment]::GetFolderPath('Desktop')) 'Fresing ToolBox.lnk'))) 'no Desktop shortcut'
$run = RegValue $runKey $runName
Check ($run -eq "`"$exe`" --autostart") "Start with Windows is on after install ($run)"
Check (@(UninstallEntries 'HKCU').Count -eq 1) 'one entry in Settings > Apps, for this user'
Check (@(UninstallEntries 'HKLM').Count -eq 0) 'nothing for all users (no administrator rights used)'
Check (Test-Path $guideMarker) "the installer left the pinning guide's marker (a first install)"

try {
# 2. Start it as Windows does at login, and see the tray icon made.
$env:FRESING_TOOLBOX_STATUS = $status
$proc = Start-Process -FilePath $exe -ArgumentList '--autostart' -PassThru
$state = WaitStatus { param($st) $st.tray } 30
Check ($state -and $state.tray) 'the installed app shows its tray icon'
Check (-not $proc.HasExited) 'the tray process runs'
Check ($state -and $state.autostartRegistered -eq $true) 'the app sees its own Start with Windows entry'
Check ($state -and $state.dropWindowVisible -eq $false) 'started at login: no window, only the tray icon'
Check ($state -and $state.guideVisible -eq $false) 'started at login: no pinning guide'
Check (Test-Path $guideMarker) 'the marker waits for the first start by the user'

# The Toolbox folder (task 0005): made at the first start in the user's home folder, with the router's manifest and
# alive.json, and the format's own checker passes it.
$state = WaitStatus { param($st) $st.folder -and $st.folder.state -eq 'ok' } 20
Check ($state -and $state.folder.state -eq 'ok' -and $state.folder.path -eq $toolbox) "the Toolbox folder is made: $toolbox"
Check (Test-Path (Join-Path $toolbox 'tools\nl.fresing.toolbox\toolbox.json')) "the router's manifest is in it"
Check (Test-Path (Join-Path $toolbox 'tools\nl.fresing.toolbox\alive.json')) 'alive.json says the router is running'
python (Join-Path $root 'tests\format-checker\check.py') $toolbox
Check ($LASTEXITCODE -eq 0) "the format's checker passes the folder the installed app made"

# A second start (as from the Start menu) ends at once and brings up the first one's window (task 0014).
$second = Start-Process -FilePath $exe -PassThru
$ended = $second.WaitForExit(20000)
Check $ended 'a second start ends by itself'
$state = WaitStatus { param($st) $st.secondInstances -eq 1 -and $st.window -and $st.window.visible } 15
Check ($state -and $state.secondInstances -eq 1 -and $state.window.visible) 'the first instance shows its window instead'
Check ($state -and $state.window.profile -eq 'nl.fresing' -and $state.window.profileErrors.Count -eq 0) "the window has Fresing's profile"
Check ((MainProcesses).Count -eq 1) "one instance only ($((MainProcesses).Count) running)"
Stop-Process -Id $proc.Id -Force
Start-Sleep -Seconds 2
Remove-Item env:FRESING_TOOLBOX_STATUS

# 2b. The first start by the user shows the pinning guide (task 0012); --quit closes the app as Quit does; the next
# start shows no guide.
$proc, $state = StartApp @()
$state = WaitStatus { param($st) $st.guideVisible } 20
Check ($state -and $state.guideVisible) 'the first start by the user shows the pinning guide'
Check (-not (Test-Path $guideMarker)) "the guide's marker is gone"
$state = WaitStatus { param($st) $st.folder -and $st.folder.state -eq 'ok' } 20
Check (Test-Path (Join-Path $routerFolder 'alive.json')) 'alive.json while it runs'
$code = QuitApp
Check ($code -eq 0) "a start with --quit ends by itself (got $code)"
Check ($proc.WaitForExit(15000)) 'the running copy quits on --quit'
Check (-not (Test-Path (Join-Path $routerFolder 'alive.json'))) 'as Quit does: alive.json is gone'
$proc, $state = StartApp @()
Start-Sleep -Seconds 3
$state = ReadStatus
Check ($state -and $state.tray -and $state.guideVisible -eq $false) 'the next start: no guide'
$code = QuitApp
Check ($code -eq 0 -and $proc.WaitForExit(15000)) 'quit again'
$code = QuitApp
Check ($code -eq 0 -and (MainProcesses).Count -eq 0) '--quit with nothing running ends and starts nothing'

# 3. The app tests, against the installed app: menu, drop window, one instance, the switch in the registry, Quit;
# and the window's tests (task 0014): tabs, a stand-in tool's safety, the close setting, House Planner's address.
$env:TOOLBOX_EXE = $exe
$env:FRESING_TOOLBOX_TRACE = Join-Path $env:RUNNER_TEMP 'toolbox-trace.txt'
Push-Location $root
node --test --test-concurrency=1 --test-timeout=300000 tests/app.test.js
$code = $LASTEXITCODE
node --test --test-concurrency=1 --test-timeout=300000 tests/window.test.js
$windowCode = $LASTEXITCODE
Pop-Location
Remove-Item env:TOOLBOX_EXE
if ($code -ne 0 -or $windowCode -ne 0) { Write-Host "The app's trace:"; Get-Content $env:FRESING_TOOLBOX_TRACE -ErrorAction SilentlyContinue }
Remove-Item env:FRESING_TOOLBOX_TRACE
Check ($code -eq 0) 'the app tests pass against the installed app'
Check ($windowCode -eq 0) "the window's tests pass against the installed app"

# 3a. The web tools' storage (task 0014): a made-up house saved in a stand-in tool and in House Planner, opened at
# its real address in the window; found again after the uninstall below and a new install (step 5).
$env:TOOLBOX_EXE = $exe
Push-Location $root
node tests/windows/tools-storage.js save
$code = $LASTEXITCODE
Pop-Location
Remove-Item env:TOOLBOX_EXE
Check ($code -eq 0) 'made-up houses saved in the window (stand-in tool, House Planner)'
Check (Test-Path $toolsData) "the web tools' storage is beside the app's data: $toolsData"
Check ((MainProcesses).Count -eq 0) 'Quit leaves no process'
Check ((RegValue $runKey $runName) -ne $null) 'Start with Windows is on again after the app tests'

# 3b. Installing again over it (an update by hand) keeps the user's choice: switch it off as the app does, install.
$settingsFile = Join-Path $appData 'settings.json'
Check (Test-Path $settingsFile) 'the app has written its settings file'
$settings = Get-Content $settingsFile -Raw | ConvertFrom-Json
$settings.startWithWindows = $false
$settings | ConvertTo-Json | Set-Content $settingsFile -Encoding utf8
Remove-ItemProperty -Path $runKey -Name $runName
# … over the running app, which the installer closes without a question (task 0012) – here with PowerShell blocked
# for the installer, so electron-builder's tasklist/taskkill way of finding the app is the one used.
$proc, $state = StartApp @('--autostart')
$state = WaitStatus { param($st) $st.folder -and $st.folder.state -eq 'ok' } 20
Check ($state -and $state.tray -and (Test-Path (Join-Path $routerFolder 'alive.json'))) 'the app runs before installing again'
$env:PSExecutionPolicyPreference = 'Restricted'
$p = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -Wait -PassThru
Remove-Item env:PSExecutionPolicyPreference
Check ($p.ExitCode -eq 0) "installing again over the running app ends with 0 (got $($p.ExitCode))"
Check ($proc.HasExited) 'the installer closed the running app'
Check (-not (Test-Path (Join-Path $routerFolder 'alive.json'))) 'it quit as Quit does (alive.json gone), not stopped by force'
Check ((MainProcesses).Count -eq 0) 'no process left of it'
Check (Test-Path (Join-Path $routerFolder 'toolbox.json')) "an update keeps the router's tool folder"
Check (-not (Test-Path $guideMarker)) 'an update leaves no pinning-guide marker'
Check ((RegValue $runKey $runName) -eq $null) 'installing again does not switch Start with Windows back on'
Check ((Get-Content $settingsFile -Raw | ConvertFrom-Json).startWithWindows -eq $false) 'installing again keeps the settings'
# Back on, so the uninstall below must remove it.
New-ItemProperty -Path $runKey -Name $runName -Value "`"$exe`" --autostart" -PropertyType String | Out-Null
} finally {

# 4. Uninstall, without questions (also when a step above stopped the script), while the app runs: the uninstaller
# closes it by itself (task 0012). Beside the router's folder: a made-up second tool, and inside the router's folder
# a junction and a folder link to folders outside, which must survive.
Get-Process -Name 'Fresing ToolBox' -ErrorAction SilentlyContinue | Stop-Process -Force
$other = Join-Path $toolbox 'tools\com.example.other'
New-Item -ItemType Directory -Force $other | Out-Null
Set-Content (Join-Path $other 'toolbox.json') '{"made up": "another tool, for the test"}'
$outside = Join-Path $env:RUNNER_TEMP 'toolbox-outside'
foreach ($kind in @('Junction', 'SymbolicLink')) {
  New-Item -ItemType Directory -Force (Join-Path $outside $kind) | Out-Null
  Set-Content (Join-Path $outside "$kind\keep.txt") 'must stay'
}
$running = $false
if (Test-Path $exe) {
  $proc, $state = StartApp @('--autostart')
  $state = WaitStatus { param($st) $st.folder -and $st.folder.state -eq 'ok' } 20
  $running = [bool]($state -and $state.tray)
}
Check $running 'the app runs before uninstalling'
foreach ($kind in @('Junction', 'SymbolicLink')) {
  try {
    New-Item -ItemType $kind -Path (Join-Path $routerFolder "linked-$kind") -Target (Join-Path $outside $kind) | Out-Null
  } catch { Write-Host "      could not make a $kind ($_)" }
}
Check (Test-Path (Join-Path $routerFolder 'linked-Junction\keep.txt')) 'a junction inside the router folder, for the test'
Check (Test-Path (Join-Path $routerFolder 'linked-SymbolicLink\keep.txt')) 'a folder link inside the router folder, for the test'
$code = Uninstall
Check ($code -eq 0) "the uninstaller ends with 0, the app running (got $code)"
for ($i = 0; $i -lt 60 -and @(UninstallEntries 'HKCU').Count -gt 0; $i++) { Start-Sleep -Milliseconds 500 }
Start-Sleep -Seconds 1
}
Check ($proc -and $proc.HasExited) 'the uninstaller closed the running app without a question'
Check (-not (Test-Path $installDir)) 'the app folder is gone'
Check (-not (Test-Path $startMenuLink)) 'the Start-menu entry is gone'
Check ((RegValue $runKey $runName) -eq $null) 'the Start with Windows entry is gone'
Check ((RegValue $approvedKey $runName) -eq $null) 'no Task Manager note about it is left'
Check (@(UninstallEntries 'HKCU').Count -eq 0) 'the entry in Settings > Apps is gone'
Check (-not (Test-Path $appData)) "the app's own data folder is gone"
Check (Test-Path $toolsData) "the web tools' storage stays (the houses saved in the window)"
Check (-not (Test-Path (Join-Path $env:LOCALAPPDATA 'fresing-toolbox-updater'))) "the installer's own copy for updates is gone"
Check ((MainProcesses).Count -eq 0) 'no process left'
# The Toolbox folder is shared by every tool and stays; the router's own tool folder goes with it (FORMAT.md 2, task
# 0012), and nothing outside it: not another tool's folder, not what a link inside it points to.
Check (-not (Test-Path $routerFolder)) "the router's tool folder is gone ($routerFolder)"
Check (Test-Path (Join-Path $toolbox 'toolbox-folder.json')) 'the shared Toolbox folder stays'
Check (Test-Path (Join-Path $other 'toolbox.json')) "another tool's folder stays"
foreach ($kind in @('Junction', 'SymbolicLink')) {
  Check (Test-Path (Join-Path $outside "$kind\keep.txt")) "what a $kind inside the router's folder points to stays"
}
Check (-not (Test-Path "HKCU:\Software\Classes\AppUserModelId\$runName")) 'no AppUserModelId entry left'

$after = Snapshot
$new = @($after | Where-Object { $before -notcontains $_ })
# Other programs on GitHub's machine also write while the test runs (Firefox made its Mozilla folders once). What
# could be ours: a name with Fresing, ToolBox or Electron in it, or a GUID-named key (electron-builder's install key).
# The app tests of task 0006 write made-up "Open with" entries (.tbsix, tb-echo-*.exe) and remove them again.
$ours = '(?i)fresing|toolbox|electron|tbsix|tb-echo|[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}'
# The web tools' storage stays on purpose (task 0014): the houses saved in House Planner in the window.
$kept = "file: $toolsData"
$left = @($new | Where-Object { $_ -match $ours -and $_ -ne $kept })
foreach ($l in $new) {
  if ($l -eq $kept) { Write-Host "      kept on purpose: $l" }
  elseif ($l -match $ours) { Write-Host "      left behind: $l" } else { Write-Host "      new, not ours (ignored): $l" }
}
Check ($left.Count -eq 0) "nothing of ours is left behind ($($left.Count) items)"

# 5. A Toolbox folder whose tools folder is a junction (moved elsewhere by the user): the uninstaller leaves it alone,
# as the app does (task 0012).
$p = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -Wait -PassThru
Check ($p.ExitCode -eq 0) "installed again for the link case (got $($p.ExitCode))"
# … and the houses saved in the window before the uninstall are there again (task 0014).
$env:TOOLBOX_EXE = $exe
Push-Location $root
node tests/windows/tools-storage.js find
$code = $LASTEXITCODE
Pop-Location
Remove-Item env:TOOLBOX_EXE
Check ($code -eq 0) 'after an uninstall and a new install the window finds the made-up houses again'
$elsewhere = Join-Path $env:RUNNER_TEMP 'toolbox-tools-elsewhere'
Move-Item (Join-Path $toolbox 'tools') $elsewhere
New-Item -ItemType Directory -Force (Join-Path $elsewhere 'nl.fresing.toolbox') | Out-Null
Set-Content (Join-Path $elsewhere 'nl.fresing.toolbox\toolbox.json') '{"made up": "the router, behind a junction"}'
New-Item -ItemType Junction -Path (Join-Path $toolbox 'tools') -Target $elsewhere | Out-Null
$code = Uninstall
Check ($code -eq 0) "uninstalled again (got $code)"
Check (Test-Path (Join-Path $elsewhere 'nl.fresing.toolbox\toolbox.json')) 'a linked tools folder is left alone'
Check (-not (Test-Path $installDir)) 'the app folder is gone again'

# 6. TOOLBOX_HOME (FORMAT.md 2) written with / and a trailing one, as Node reads it: that folder's router folder goes,
# the one in the home folder is not touched.
$p = Start-Process -FilePath $setup.FullName -ArgumentList '/S' -Wait -PassThru
Check ($p.ExitCode -eq 0) "installed again for TOOLBOX_HOME (got $($p.ExitCode))"
$home2 = Join-Path $env:RUNNER_TEMP 'toolbox-home-2\Toolbox'
New-Item -ItemType Directory -Force (Join-Path $home2 'tools\nl.fresing.toolbox') | Out-Null
Set-Content (Join-Path $home2 'toolbox-folder.json') '{"format": "toolbox-folder", "version": "0.2"}'
Set-Content (Join-Path $home2 'tools\nl.fresing.toolbox\toolbox.json') '{"made up": "the router"}'
$env:TOOLBOX_HOME = ($home2 -replace '\\', '/') + '/'
$code = Uninstall
Remove-Item env:TOOLBOX_HOME
Check ($code -eq 0) "uninstalled with TOOLBOX_HOME=…/ (got $code)"
Check (-not (Test-Path (Join-Path $home2 'tools\nl.fresing.toolbox'))) "the router's folder under TOOLBOX_HOME is gone"
Check (Test-Path (Join-Path $home2 'toolbox-folder.json')) 'that Toolbox folder stays'
Check (Test-Path (Join-Path $elsewhere 'nl.fresing.toolbox\toolbox.json')) 'the one in the home folder is not touched'

Write-Host "The install test took $([math]::Round(((Get-Date) - $started).TotalSeconds)) s; $script:failed failed."
exit $script:failed
