@echo off
echo ============================================
echo   Poultry Farm Management System
echo ============================================
echo.
echo Starting Backend (Flask API)...
start "Backend - Flask API" cmd /k "cd /d %~dp0backend && pip install -r requirements.txt && python app.py"
echo.
echo Waiting for backend to start...
timeout /t 4 /nobreak > nul
echo.
echo Starting Frontend (React)...
start "Frontend - React" cmd /k "cd /d %~dp0frontend && npm install && npm run dev"
echo.
echo ============================================
echo   Open browser: http://localhost:3000
echo ============================================
echo.
pause
