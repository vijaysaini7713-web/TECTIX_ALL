@echo off
cd /d "%~dp0"
curl.exe --silent --fail http://127.0.0.1:4189/admin >nul 2>&1
if errorlevel 1 (
  if not exist dist-desktop\index.html call npm.cmd exec --offline -- vite build --mode desktop --outDir dist-desktop
  start "Tectix local server" /min node desktop.mjs
  timeout /t 2 /nobreak >nul
)
start "" http://127.0.0.1:4189/admin
