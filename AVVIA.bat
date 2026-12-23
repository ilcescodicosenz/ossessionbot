@echo off
chcp 65001 >nul
title Ossession Bot
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 if exist "%ProgramFiles%\nodejs\node.exe" set "PATH=%ProgramFiles%\nodejs;%PATH%"
where node >nul 2>nul
if errorlevel 1 (
  echo.
  echo   Manca Node.js, il programma che fa girare il bot. Lo installo adesso.
  echo   Se Windows chiede il permesso, premi Si.
  echo.
  winget install --id OpenJS.NodeJS.LTS -e --accept-source-agreements --accept-package-agreements
  set "PATH=%ProgramFiles%\nodejs;%PATH%"
)
node -e "const v=process.versions.node.split('.').map(Number);process.exit(v[0]>22||(v[0]===22&&v[1]>=13)?0:1)" 2>nul
if errorlevel 1 (
  echo.
  echo   Serve Node.js versione 22 o piu nuova.
  echo   Scaricalo da https://nodejs.org ^(pulsante LTS^), installalo e riapri questo file.
  echo.
  pause
  exit /b 1
)
if not exist "node_modules\baileys" goto installa
if not exist "node_modules\sharp" goto installa
goto avvia
:installa
echo.
echo   Primo avvio: scarico i pezzi del bot. Ci vogliono pochi minuti.
echo.
call npm install --omit=dev --no-audit --no-fund
if errorlevel 1 (
  echo.
  echo   Qualcosa non si e scaricato. Controlla internet e riapri questo file.
  echo.
  pause
  exit /b 1
)
:avvia
node --no-warnings avvio.js
if errorlevel 1 pause
