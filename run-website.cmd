@echo off
setlocal
powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0run-windows.ps1"
set "exitCode=%errorlevel%"
if not "%exitCode%"=="0" (
    echo Website startup failed. See the message above.
    pause
)
exit /b %exitCode%
