@echo off
title Learn ML - course site
cd /d "%~dp0"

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
rem Build only when the site changed since the last build (or was never built).
set NEEDS_BUILD=1
if exist ".next\BUILD_ID" (
  powershell -NoProfile -Command "$b=(Get-Item '.next\BUILD_ID').LastWriteTime; $n=Get-ChildItem src,public,next.config.ts,package.json,.env.local -Recurse -File -ErrorAction SilentlyContinue | Where-Object { $_.LastWriteTime -gt $b } | Select-Object -First 1; if ($n) { exit 1 } else { exit 0 }"
  if not errorlevel 1 set NEEDS_BUILD=0
)

if "%NEEDS_BUILD%"=="1" (
  echo Building the site, about a minute. This happens only after changes.
  echo.
  call npm run build
  if errorlevel 1 (
    echo.
    echo The build failed. Read the messages above, or use start-dev.bat to see the error in the browser.
    pause
    exit /b 1
  )
) else (
  echo No changes since the last build: starting right away.
)

echo.
echo Starting the site at http://localhost:3000
echo Keep this window open while you use the site. Close it to stop the site.
echo.

rem Open the browser a few seconds later, once the server is up.
start "" /min powershell -NoProfile -WindowStyle Hidden -Command "Start-Sleep 4; Start-Process 'http://localhost:3000'"

call npm start
pause
