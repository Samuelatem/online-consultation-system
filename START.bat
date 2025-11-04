@echo off
echo ================================================
echo  MEDICAL CONSULTATION APP - QUICK RESTART
echo ================================================
echo.

echo [1/3] Stopping existing processes...
powershell -Command "Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force"
timeout /t 2 /nobreak >nul

echo [2/3] Starting Backend Server (Port 4000)...
start "Backend Server" cmd /k "cd server && npm start"
timeout /t 5 /nobreak >nul

echo [3/3] Starting Frontend (Port 5173)...
start "Frontend" cmd /k "npm run dev"

echo.
echo ================================================
echo  SERVERS STARTED!
echo ================================================
echo.
echo Backend:  http://localhost:4000
echo Frontend: http://localhost:5173
echo.
echo CHECK THE NEW WINDOWS FOR SERVER STATUS
echo.
pause
