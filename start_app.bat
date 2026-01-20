@echo off
title File Upload App Starter

echo ===============================================
echo File Upload Application Starter
echo ===============================================
echo 1. Start Backend Service
echo 2. Start Frontend Service  
echo 3. Start All Services
echo 4. Exit
echo ===============================================

:MENU
set /p CHOICE=Enter your choice: 

if "%CHOICE%"=="1" (
    echo Starting backend service...
    cd backend
    start "Backend Service" cmd /k "node app.js"
    echo Backend service started. Check the new window for status.
    pause
    goto MENU
) else if "%CHOICE%"=="2" (
    echo Starting frontend service...
    cd frontend
    start "Frontend Service" cmd /k "npm run dev"
    echo Frontend service started. Check the new window for status.
    pause
    goto MENU
) else if "%CHOICE%"=="3" (
    echo Starting all services...
    cd backend
    start "Backend Service" cmd /k "node app.js"
    cd ..
    cd frontend
    start "Frontend Service" cmd /k "npm run dev"
    echo All services started. Check the new windows for status.
    echo Frontend URL: http://10.28.1.51:3000/
    echo Backend URL: http://10.28.1.51:3002/
    pause
    goto MENU
) else if "%CHOICE%"=="4" (
    echo Exiting script...
    exit
) else (
    echo Invalid choice. Please try again.
    pause
    cls
    echo ===============================================
    echo File Upload Application Starter
    echo ===============================================
    echo 1. Start Backend Service
    echo 2. Start Frontend Service  
    echo 3. Start All Services
    echo 4. Exit
    echo ===============================================
    goto MENU
)
