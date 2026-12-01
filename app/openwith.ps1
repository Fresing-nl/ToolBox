# The "Open with" list of one extension, read from the registry (task 0006). Run by app/programs.js with
# powershell.exe -EncodedCommand; the extension and the most programs to list are filled in there (the extension only
# after it is checked: a dot and 1-16 letters or digits). Comment lines are left out of the command.
# Writes one line: the list as JSON in UTF-8, in base64; nothing when it cannot run (then the list is not known).
#
# What it reads, for the extension:
# - ProgIDs: Software\Classes\<ext>\OpenWithProgids (user and machine), the extension's own ProgID (its default value),
#   SystemFileAssociations\<ext>\OpenWithProgids, and Explorer's per-user FileExts\<ext>\UserChoice,
#   UserChoiceLatest and OpenWithProgids;
# - program file names: Software\Classes\<ext>\OpenWithList (user and machine), SystemFileAssociations\<ext>\
#   OpenWithList, and Explorer's FileExts\<ext>\OpenWithList (the programs picked with "Open with" before).
# A ProgID becomes a program through its open command: the verb its shell key names first (else, or when that verb is
# missing, "open"). A program file
# name through Applications\<name>\shell (the same way; none when it has NoOpenWith), else App Paths\<name>. ProgIDs
# and Applications are looked up in HKEY_CLASSES_ROOT, Windows' own merge of the user's and the machine's classes.
# A command is used only when it is the program and the file and nothing else ("%1", %1, "%L", %L, optionally %*):
# ToolBox starts a program with the file as its one argument, so a command with more in it (-jar …, /dde, a
# launcher's own switches) would not do what Windows does. The program must be an .exe on a fixed local drive
# (C:\…, after environment variables are expanded) that exists: a network drive could hold up the list.
# Its name: FriendlyAppName (of the verb, else of Applications\<name>; not the "@dll,-id" kind), else the program's file
# description, else its product name, else its file name without .exe.
$ErrorActionPreference = 'SilentlyContinue'
$ext = '__EXT__'
$out = New-Object System.Collections.ArrayList
$seen = @{}
$hkcu = [Microsoft.Win32.RegistryKey]::OpenBaseKey('CurrentUser', 'Registry64')
$hklm = [Microsoft.Win32.RegistryKey]::OpenBaseKey('LocalMachine', 'Registry64')
$hkcr = [Microsoft.Win32.RegistryKey]::OpenBaseKey('ClassesRoot', 'Registry64')
$fileExts = $null
$fileExts = $hkcu.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\' + $ext)
function TbKey($parent, [string]$sub) {
  $k = $null
  if ($parent -ne $null) { $k = $parent.OpenSubKey($sub) }
  return $k
}
function TbText($v) { if ($v -is [string] -and $v.Trim() -ne '') { return $v.Trim() } else { return $null } }
function TbName($v) { $n = TbText $v; if ($n -and $n.StartsWith('@')) { return $null } else { return $n } }
function TbExe([string]$cmd) {
  if (-not $cmd) { return $null }
  $cmd = $cmd.Trim()
  $p = $null
  $rest = $null
  if ($cmd.StartsWith('"')) {
    $end = $cmd.IndexOf('"', 1)
    if ($end -lt 2) { return $null }
    $p = $cmd.Substring(1, $end - 1)
    $rest = $cmd.Substring($end + 1)
  } else {
    $m = [regex]::Match($cmd, '^(.+?\.exe)(\s.*)?$', 'IgnoreCase')
    if (-not $m.Success) { return $null }
    $p = $m.Groups[1].Value
    $rest = $m.Groups[2].Value
  }
  if (-not [regex]::IsMatch([string]$rest, '^\s*("%[1Ll]"|%[1Ll])?(\s+%\*)?\s*$')) { return $null }
  $p = [Environment]::ExpandEnvironmentVariables($p)
  if (-not [regex]::IsMatch($p, '^[A-Za-z]:\\.*\.exe$', 'IgnoreCase')) { return $null }
  $drive = $null
  $drive = New-Object System.IO.DriveInfo($p.Substring(0, 1))
  if ($drive -eq $null -or $drive.DriveType -ne [System.IO.DriveType]::Fixed) { return $null }
  if (-not [IO.File]::Exists($p)) { return $null }
  return [IO.Path]::GetFullPath($p)
}
function TbAdd([string]$exe, $friendly) {
  if (-not $exe) { return }
  $key = $exe.ToLowerInvariant()
  if ($seen.ContainsKey($key) -or $out.Count -ge __MAX__) { return }
  $seen[$key] = $true
  $name = TbName $friendly
  if (-not $name) {
    $app = TbKey $hkcr ('Applications\' + [IO.Path]::GetFileName($exe))
    if ($app -ne $null) { $name = TbName $app.GetValue('FriendlyAppName') }
  }
  if (-not $name) {
    $v = $null
    $v = [Diagnostics.FileVersionInfo]::GetVersionInfo($exe)
    if ($v -ne $null) { $name = TbText $v.FileDescription; if (-not $name) { $name = TbText $v.ProductName } }
  }
  if (-not $name) { $name = [IO.Path]::GetFileNameWithoutExtension($exe) }
  [void]$out.Add([pscustomobject]@{ name = $name; path = $exe })
}
# the open command of a ProgID or an Applications\<name> key: true when it gave a program
function TbFromShell($key) {
  $shell = TbKey $key 'shell'
  if ($shell -eq $null) { return $false }
  $verb = TbText $shell.GetValue('')
  if ($verb) { $verb = ($verb -split ',')[0].Trim() } else { $verb = 'open' }
  $v = TbKey $shell $verb
  if ($v -eq $null -and $verb -ne 'open') { $v = TbKey $shell 'open' }
  $c = TbKey $v 'command'
  if ($c -eq $null) { return $false }
  $exe = TbExe ([string]$c.GetValue(''))
  if (-not $exe) { return $false }
  TbAdd $exe $v.GetValue('FriendlyAppName')
  return $true
}
function TbAppPath([string]$exeName) {
  foreach ($root in @($hkcu, $hklm)) {
    $k = TbKey $root ('Software\Microsoft\Windows\CurrentVersion\App Paths\' + $exeName)
    if ($k -ne $null) { $p = TbExe ('"' + ([string]$k.GetValue('')).Trim('"') + '"'); if ($p) { return $p } }
  }
  return $null
}
$progids = New-Object System.Collections.ArrayList
$exes = New-Object System.Collections.ArrayList
foreach ($root in @($hkcu, $hklm)) {
  $e = TbKey $root ('Software\Classes\' + $ext)
  if ($e -eq $null) { continue }
  $own = TbText $e.GetValue('')
  if ($own) { [void]$progids.Add($own) }
  $k = TbKey $e 'OpenWithProgids'; if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n) { [void]$progids.Add($n) } } }
  $k = TbKey $e 'OpenWithList'; if ($k -ne $null) { foreach ($n in $k.GetSubKeyNames()) { [void]$exes.Add($n) } }
}
$sfa = TbKey $hkcr ('SystemFileAssociations\' + $ext)
if ($sfa -ne $null) {
  $k = TbKey $sfa 'OpenWithProgids'; if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n) { [void]$progids.Add($n) } } }
  $k = TbKey $sfa 'OpenWithList'; if ($k -ne $null) { foreach ($n in $k.GetSubKeyNames()) { [void]$exes.Add($n) } }
}
if ($fileExts -ne $null) {
  foreach ($choice in @('UserChoiceLatest', 'UserChoice')) {
    $k = TbKey $fileExts $choice; if ($k -ne $null) { $p = TbText $k.GetValue('ProgId'); if ($p) { [void]$progids.Insert(0, $p) } }
  }
  $k = TbKey $fileExts 'OpenWithProgids'; if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n) { [void]$progids.Add($n) } } }
  $k = TbKey $fileExts 'OpenWithList'
  if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n -and $n -ne 'MRUList') { $x = TbText $k.GetValue($n); if ($x) { [void]$exes.Add($x) } } } }
}
foreach ($p in $progids) { [void](TbFromShell (TbKey $hkcr $p)) }
foreach ($x in $exes) {
  if ($x.IndexOfAny([char[]]'\/:') -ge 0) { continue }
  $app = TbKey $hkcr ('Applications\' + $x)
  if ($app -ne $null -and $app.GetValue('NoOpenWith') -ne $null) { continue }
  if (-not (TbFromShell $app)) { $p = TbAppPath $x; if ($p) { TbAdd $p $null } }
}
$json = ConvertTo-Json -InputObject @($out) -Compress
[Console]::Out.Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json)))
