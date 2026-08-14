@echo off
title Taskly - To-Do App
echo.
echo  Taskly - To-Do App
echo  ==============================
echo  Starting dev server and opening in browser...
echo.
cd /d "%~dp0"
start "" "http://localhost:4321"
npx astro dev
pause
