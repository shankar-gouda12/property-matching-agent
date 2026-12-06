@echo off
cd /d "%~dp0"
echo ==============================================
echo  Starting Property Matching Agent Frontend...
echo ==============================================
npm.cmd run dev
pause

