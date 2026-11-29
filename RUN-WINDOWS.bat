@echo off
chcp 65001 >nul
echo === BARQ POS - local run ===
where node >nul 2>nul || (echo Node.js is not installed. Install the LTS from https://nodejs.org then run this file again. & pause & exit /b)
if not exist node_modules (echo Installing packages, first time only... & call npm install)
start "" http://localhost:3000
call npm run dev
pause
