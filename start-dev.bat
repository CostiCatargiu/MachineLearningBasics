@echo off
title Learn ML - editing mode
cd /d "%~dp0"

rem Editing mode: changes to lessons and components appear in the browser right away,
rem but pages load more slowly than with start.bat. Use this while writing lessons.

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed. Download it from https://nodejs.org and run this file again.
  pause
  exit /b 1
)

if not exist node_modules (
  echo First start: installing packages, this takes a minute...
  call npm install
  if errorlevel 1 (
    echo Installing packages failed.
    pause
    exit /b 1
  )
)

echo.
echo Starting the site in editing mode at http://localhost:3000
echo Keep this window open while you use the site. Close it to stop the site.
echo.

start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 5; Start-Process 'http://localhost:3000'"

call npm run dev
pause
