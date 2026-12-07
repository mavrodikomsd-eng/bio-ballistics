@echo off
title Bio-Ballistics Launcher
cd /d "%~dp0"

if not exist "node_modules" (
  echo Installing dependencies...
  call npm install
)

echo Starting Bio-Ballistics on http://localhost:5174/ ...
start "Bio-Ballistics Server" cmd /c "npm run dev -- --port 5174"
timeout /t 2 /nobreak >nul
start "" "http://localhost:5174/"
