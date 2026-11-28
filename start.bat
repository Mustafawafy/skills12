@echo off
echo =======================================================================
echo          Edu-Modern Learning Skills - Educational Web Platform
echo =======================================================================
echo.
echo Starting the server on http://localhost:3000...
echo.

if exist "C:\Program Files\nodejs\node.exe" (
    "C:\Program Files\nodejs\node.exe" server.js
) else (
    node server.js
)

pause
