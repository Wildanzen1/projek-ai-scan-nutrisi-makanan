@echo off
title NutriScan AI - Server Lokal
cd /d "%~dp0"

echo ====================================================
echo   Menjalankan NutriScan AI di PC Lokal...
echo   Membuka browser di http://127.0.0.1:3000
echo ====================================================
echo.

start "" "http://127.0.0.1:3000"
node server.js

pause
