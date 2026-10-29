@echo off
cd /d "%~dp0..\.."
node scripts\launch-arcade.mjs --no-browser
if errorlevel 1 (
  echo Starting XI could not start. Please check the error above.
  pause
  exit /b 1
)
start "" "http://127.0.0.1:4173/#/games/starting-eleven"

