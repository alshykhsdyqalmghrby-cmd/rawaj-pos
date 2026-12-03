@echo off
chcp 65001 >nul
where node >nul 2>nul || (echo Install Node.js LTS first: https://nodejs.org & pause & exit /b)
call npm install || (echo npm install failed & pause & exit /b)
call npm run dist:win || (echo Build failed - send a screenshot of this window & pause & exit /b)
echo.
echo Done. Installer is inside the "release" folder.
explorer release
pause
