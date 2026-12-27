@echo off
setlocal

if "%~1"=="" goto usage
if "%~2"=="" goto usage
if "%~3"=="" goto usage

:: Wait for process to exit (max 30 seconds)
powershell -NoProfile -Command "$i=0; while((Get-Process -Id %1 -ErrorAction SilentlyContinue) -and ($i -lt 150)){ Start-Sleep -Milliseconds 200; $i++ }"

:: Clean stale legacy music files
if exist "%~3\web\bistro\assets\music.mp3" del /f /q "%~3\web\bistro\assets\music.mp3" 2>nul
if exist "%~3\assets\music\*.ogg" del /f /q "%~3\assets\music\*.ogg" 2>nul

:: Extract to staging folder and copy over target dir (robocopy retries brief file locks)
set "STAGE=%TEMP%\CuyUpdate\extracted"
if exist "%STAGE%" rmdir /s /q "%STAGE%" 2>nul
powershell -NoProfile -Command "$stage='%STAGE%'; New-Item -ItemType Directory -Force -Path $stage | Out-Null; Expand-Archive -Path '%~2' -DestinationPath $stage -Force; $src=$stage; $subs=Get-ChildItem -Path $stage -Directory; if($subs.Count -eq 1 -and -not (Test-Path (Join-Path $stage 'Cuy.exe')) -and (Test-Path (Join-Path $subs[0].FullName 'Cuy.exe'))){ $src=$subs[0].FullName }; robocopy $src '%~3' /E /IS /IT /R:5 /W:1 /NFL /NDL /NJH /NJS /NC /NS | Out-Null; if($LASTEXITCODE -ge 8){ Copy-Item -Path (Join-Path $src '*') -Destination '%~3' -Recurse -Force }"

:: Update Desktop and Start Menu shortcuts to point to the latest Cuy.exe and new icon, plus HKCU Run entry
powershell -NoProfile -Command "try { $app='%~3'; $exe=Join-Path $app 'Cuy.exe'; $ico=Join-Path $app 'assets\app-icon\cuy.ico'; $iconLoc=if(Test-Path $ico){$ico+',0'}else{$exe+',0'}; $ws=New-Object -ComObject WScript.Shell; $desk=[Environment]::GetFolderPath('Desktop'); $cuyLnk=Join-Path $desk 'Cuy.lnk'; $s=$ws.CreateShortcut($cuyLnk); $s.TargetPath=$exe; $s.WorkingDirectory=$app; $s.IconLocation=$iconLoc; $s.Save(); $roots=@($desk,[Environment]::GetFolderPath('CommonDesktopDirectory'),[Environment]::GetFolderPath('Programs'),[Environment]::GetFolderPath('CommonPrograms')); foreach($r in $roots){ if(-not $r -or -not (Test-Path $r)){continue}; Get-ChildItem -Path $r -Filter '*.lnk' -Recurse -ErrorAction SilentlyContinue | ForEach-Object { try { $sc=$ws.CreateShortcut($_.FullName); if($sc.TargetPath -and ($sc.TargetPath -match 'Cuy\.exe$')){ $sc.TargetPath=$exe; $sc.WorkingDirectory=$app; $sc.IconLocation=$iconLoc; $sc.Save() } } catch {} } }; $runKey='HKCU:\Software\Microsoft\Windows\CurrentVersion\Run'; $cur=(Get-ItemProperty -Path $runKey -Name 'Cuy' -ErrorAction SilentlyContinue).Cuy; if($cur){ Set-ItemProperty -Path $runKey -Name 'Cuy' -Value ('\"'+$exe+'\"') } } catch {}"

:: Refresh Windows Explorer icon cache
start "" /b ie4uinit.exe -show >nul 2>nul

:: Relaunch before deleting temporary files
start "" "%~3\Cuy.exe"

:: Cleanup: delete zip and staging folder (do not remove running script dir before launch)
if exist "%~2" del /f /q "%~2" 2>nul
if exist "%STAGE%" rmdir /s /q "%STAGE%" 2>nul

goto eof

:usage
echo Usage: apply-update.cmd ^<pid^> ^<zip-path^> ^<target-dir^>
exit /b 1

:eof
endlocal
