@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if errorlevel 1 goto no_node

where npm >nul 2>nul
if errorlevel 1 goto no_npm

if not exist "node_modules" (
    echo Dipendenze non trovate: installazione in corso...
    call npm install
    if errorlevel 1 goto failed
)

if not defined OCEANSAVER_API_KEY (
    echo Nota: imposta OCEANSAVER_API_KEY per usare i comandi musicali.
)

echo Avvio di Ossession Bot...
call npm start
set "BOT_EXIT_CODE=%ERRORLEVEL%"
if not "%BOT_EXIT_CODE%"=="0" (
    echo Il bot si e' chiuso con un errore.
    pause
)
exit /b %BOT_EXIT_CODE%

:no_node
echo Node.js non trovato. Installa Node.js LTS e riapri questo file.
goto failed

:no_npm
echo npm non trovato. Reinstalla Node.js LTS con npm incluso.
goto failed

:failed
pause
exit /b 1
