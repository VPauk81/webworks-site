@echo off
chcp 65001 >nul
title WebWorks - сервер сайта
cd /d "%~dp0"
echo.
echo  Сайт:    http://localhost:8000
echo  Кабинет: http://localhost:8000/admin.html
echo.
echo  Не закрывайте это окно, пока работаете с сайтом.
echo  Чтобы остановить сервер, закройте окно или нажмите Ctrl+C.
echo.
start "" "http://localhost:8000/admin.html"
python -u server.py
pause
