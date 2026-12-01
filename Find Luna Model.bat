@echo off
title Rally. - find the luna model
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 set "PATH=%LOCALAPPDATA%\RallyNode;%PATH%"
node tools\find-luna.js
echo   Done. You can close this window and tell Claude "ran it".
pause
