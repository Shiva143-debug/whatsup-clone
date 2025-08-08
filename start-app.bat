@echo off
echo ========================================
echo    WhatsApp Clone - Startup Script
echo ========================================
echo.

echo Step 1: Setting up database...
cd server
call npm run setup
if %errorlevel% neq 0 (
    echo Database setup failed!
    pause
    exit /b 1
)

echo.
echo Step 2: Testing backend connection...
call npm test
if %errorlevel% neq 0 (
    echo Backend test failed!
    pause
    exit /b 1
)

echo.
echo Step 3: Starting backend server...
start "WhatsApp Clone Backend" cmd /k "npm run dev"

echo.
echo Step 4: Installing frontend dependencies...
cd ..
call npm install
if %errorlevel% neq 0 (
    echo Frontend dependencies installation failed!
    pause
    exit /b 1
)

echo.
echo Step 5: Starting frontend...
timeout /t 3 /nobreak > nul
start "WhatsApp Clone Frontend" cmd /k "npm start"

echo.
echo ========================================
echo    Application is starting up!
echo ========================================
echo.
echo Backend: http://localhost:5001
echo Frontend: http://localhost:3000
echo.
echo Both servers are running in separate windows.
echo Close this window when you're done.
echo.
pause