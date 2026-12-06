@echo off
cd /d "%~dp0"
echo ==============================================
echo  Starting Property Matching Agent Backend...
echo ==============================================
.\venv\Scripts\python.exe -m uvicorn main:app --reload --host 127.0.0.1 --port 8000
pause

