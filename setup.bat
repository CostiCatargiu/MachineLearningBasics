@echo off
title Learn ML - setup
cd /d "%~dp0"

rem Installs everything the site needs on a new Windows computer, then builds it once.
rem Run it again after pulling new changes. Needs Node.js 22.13 or newer (node:sqlite).

where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is not installed.
  echo Install the LTS version from https://nodejs.org, or run:  winget install OpenJS.NodeJS.LTS
  echo Then open a new window and run setup.bat again.
  pause
  exit /b 1
)

node -e "const [a,b]=process.versions.node.split('.').map(Number); process.exit(a>22||(a===22&&b>=13)?0:1)"
if errorlevel 1 (
  for /f %%v in ('node -v') do echo Node.js %%v is too old. Version 22.13 or newer is needed. Install the LTS version from https://nodejs.org.
  pause
  exit /b 1
)

for /f %%v in ('node -v') do echo Node.js %%v found.
echo.
echo Installing packages (npm ci, exact versions from package-lock.json)...
call npm ci
if errorlevel 1 (
  echo npm ci failed. Trying npm install instead...
  call npm install
  if errorlevel 1 (
    echo Installing packages failed. Check the internet connection or the proxy settings of npm.
    pause
    exit /b 1
  )
)

if not exist .env.local (
  echo Creating .env.local from .env.example
  copy /y .env.example .env.local >nul
)

echo.
echo Building the site, about a minute...
call npm run build
if errorlevel 1 (
  echo The build failed. Read the messages above.
  pause
  exit /b 1
)

echo.
echo Setup finished. Start the site with start.bat, then open http://localhost:3000
pause
