# The "Open with" list of one extension, read from the registry (task 0006). Run by app/programs.js with
# powershell.exe -EncodedCommand; __EXT__ and __MAX__ are filled in there (the extension only after it is checked).
# Writes one line: the list as JSON in UTF-8, in base64.
#
# What the script reads, for the extension (HKCU first: it wins in Windows' own merged view, HKEY_CLASSES_ROOT):
# - ProgIDs: Software\Classes\<ext>\OpenWithProgids (user and machine), the extension's own ProgID (its default
# value), and Explorer's per-user FileExts\<ext>\OpenWithProgids and UserChoice;
# - program file names: Software\Classes\<ext>\OpenWithList (user and machine) and Explorer's FileExts\<ext>\
# OpenWithList (the programs the user picked with "Open with" before).
# A ProgID becomes a program through its open command (shell\<default verb or open>\command); a program file name
# through Software\Classes\Applications\<name>\shell\open\command, else App Paths\<name>. The program is the
# command's first part: quoted, or up to ".exe"; environment variables expanded; it must be an absolute path to an
# .exe that exists. Its name: FriendlyAppName (of the verb, else of Applications\<name>; not the "@dll,-id" kind),
# else the program's file description, else its product name, else its file name without .exe.
$ErrorActionPreference = 'SilentlyContinue'
$ext = '__EXT__'
$out = New-Object System.Collections.ArrayList
$seen = @{}
$hkcu = [Microsoft.Win32.RegistryKey]::OpenBaseKey('CurrentUser', 'Registry64')
$hklm = [Microsoft.Win32.RegistryKey]::OpenBaseKey('LocalMachine', 'Registry64')
$classes = @($hkcu.OpenSubKey('Software\Classes'), $hklm.OpenSubKey('Software\Classes')) | Where-Object { $_ -ne $null }
$fileExts = $hkcu.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\Explorer\FileExts\' + $ext)
function ClassKey([string]$sub) {
  foreach ($c in $classes) { $k = $c.OpenSubKey($sub); if ($k -ne $null) { return $k } }
  return $null
}
function TbText($v) { if ($v -is [string] -and $v.Trim() -ne '') { return $v.Trim() } else { return $null } }
function ExeOf([string]$cmd) {
  if (-not $cmd) { return $null }
  $cmd = $cmd.Trim()
  if ($cmd.StartsWith('"')) {
    $end = $cmd.IndexOf('"', 1)
    if ($end -lt 2) { return $null }
    $p = $cmd.Substring(1, $end - 1)
  } else {
    $m = [regex]::Match($cmd, '^(.+?\.exe)(\s|$)', 'IgnoreCase')
    if (-not $m.Success) { return $null }
    $p = $m.Groups[1].Value
  }
  $p = [Environment]::ExpandEnvironmentVariables($p)
  if (-not $p.ToLowerInvariant().EndsWith('.exe')) { return $null }
  if (-not [IO.Path]::IsPathRooted($p) -or $p.StartsWith('\\')) { return $null }
  if (-not [IO.File]::Exists($p)) { return $null }
  return [IO.Path]::GetFullPath($p)
}
function AppPath([string]$exeName) {
  foreach ($root in @($hkcu, $hklm)) {
    $k = $root.OpenSubKey('Software\Microsoft\Windows\CurrentVersion\App Paths\' + $exeName)
    if ($k -ne $null) { $p = ExeOf ('"' + ([string]$k.GetValue('')).Trim('"') + '"'); if ($p) { return $p } }
  }
  return $null
}
function TbAdd([string]$exe, $friendly, [string]$source) {
  if (-not $exe) { return }
  $key = $exe.ToLowerInvariant()
  if ($seen.ContainsKey($key) -or $out.Count -ge __MAX__) { return }
  $seen[$key] = $true
  $name = TbText $friendly
  if ($name -and $name.StartsWith('@')) { $name = $null }
  if (-not $name) {
    $app = ClassKey ('Applications\' + [IO.Path]::GetFileName($exe))
    if ($app -ne $null) { $name = TbText $app.GetValue('FriendlyAppName'); if ($name -and $name.StartsWith('@')) { $name = $null } }
  }
  if (-not $name) {
    $v = [Diagnostics.FileVersionInfo]::GetVersionInfo($exe)
    $name = TbText $v.FileDescription
    if (-not $name) { $name = TbText $v.ProductName }
  }
  if (-not $name) { $name = [IO.Path]::GetFileNameWithoutExtension($exe) }
  [void]$out.Add([pscustomobject]@{ name = $name; path = $exe; source = $source })
}
function FromShell($key, [string]$source) {
  if ($key -eq $null) { return }
  $shell = $key.OpenSubKey('shell')
  if ($shell -eq $null) { return }
  $verbs = @()
  $first = TbText $shell.GetValue('')
  if ($first) { $verbs += ($first -split ',')[0].Trim() }
  $verbs += 'open'
  $verbs += $shell.GetSubKeyNames()
  foreach ($verb in $verbs) {
    $v = $shell.OpenSubKey($verb)
    if ($v -eq $null) { continue }
    $c = $v.OpenSubKey('command')
    if ($c -eq $null) { continue }
    $exe = ExeOf ([string]$c.GetValue(''))
    if ($exe) { TbAdd $exe $v.GetValue('FriendlyAppName') $source; return }
  }
}
$progids = New-Object System.Collections.ArrayList
$exes = New-Object System.Collections.ArrayList
foreach ($c in $classes) {
  $e = $c.OpenSubKey($ext)
  if ($e -eq $null) { continue }
  $own = TbText $e.GetValue('')
  if ($own) { [void]$progids.Add($own) }
  $k = $e.OpenSubKey('OpenWithProgids'); if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n) { [void]$progids.Add($n) } } }
  $k = $e.OpenSubKey('OpenWithList'); if ($k -ne $null) { foreach ($n in $k.GetSubKeyNames()) { [void]$exes.Add($n) } }
}
if ($fileExts -ne $null) {
  $k = $fileExts.OpenSubKey('UserChoice'); if ($k -ne $null) { $p = TbText $k.GetValue('ProgId'); if ($p) { [void]$progids.Insert(0, $p) } }
  $k = $fileExts.OpenSubKey('OpenWithProgids'); if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n) { [void]$progids.Add($n) } } }
  $k = $fileExts.OpenSubKey('OpenWithList')
  if ($k -ne $null) { foreach ($n in $k.GetValueNames()) { if ($n -and $n -ne 'MRUList') { $x = TbText $k.GetValue($n); if ($x) { [void]$exes.Add($x) } } } }
}
foreach ($p in $progids) { FromShell (ClassKey $p) 'progid' }
foreach ($x in $exes) {
  if ($x.IndexOfAny([char[]]'\/') -ge 0) { continue }
  $app = ClassKey ('Applications\' + $x)
  if ($app -ne $null -and $app.GetValue('NoOpenWith') -ne $null) { continue }
  $before = $out.Count
  FromShell $app 'list'
  if ($out.Count -eq $before) { $p = AppPath $x; if ($p) { TbAdd $p $null 'list' } }
}
$json = ConvertTo-Json -InputObject @($out) -Compress
[Console]::Out.Write([Convert]::ToBase64String([Text.Encoding]::UTF8.GetBytes($json)))
