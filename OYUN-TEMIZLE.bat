@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Oyun arsivi taraniyor (2500+ oyun, birkac dakika surer)...
echo Once sadece rapor icin deneme yapmak istersen: node tools\check-play-urls.js --dry
echo.
node tools\check-play-urls.js
echo.
pause
