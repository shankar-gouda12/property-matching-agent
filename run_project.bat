@echo off
cd /d "%~dp0"
echo =======================================================
echo   Launching Property Matching Agent (Full Stack)
echo =======================================================
echo 1. Starting Backend on http://127.0.0.1:8000 ...
start "Property Matching - Backend" cmd /k "cd /d %~dp0backend && .\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000"

echo 2. Starting Frontend on http://localhost:3000 ...
start "Property Matching - Frontend" cmd /k "cd /d %~dp0frontend && npm.cmd run dev"

echo.
echo Both servers are starting up in separate windows!
echo - Backend API:  http://127.0.0.1:8000
echo - Frontend App: http://localhost:3000
echo - Login:        admin / admin1122
echo.
pause

