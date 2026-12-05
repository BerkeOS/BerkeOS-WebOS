@echo off
cd /d "%~dp0proxy"
start "" http://localhost:8080
node server.js
pause
