Write-Host "========================================" -ForegroundColor Green
Write-Host "    WhatsApp Clone - Startup Script" -ForegroundColor Green
Write-Host "========================================" -ForegroundColor Green
Write-Host ""

try {
    Write-Host "Step 1: Setting up database..." -ForegroundColor Yellow
    Set-Location "server"
    npm run setup
    if ($LASTEXITCODE -ne 0) {
        throw "Database setup failed!"
    }

    Write-Host ""
    Write-Host "Step 2: Testing backend connection..." -ForegroundColor Yellow
    npm test
    if ($LASTEXITCODE -ne 0) {
        throw "Backend test failed!"
    }

    Write-Host ""
    Write-Host "Step 3: Starting backend server..." -ForegroundColor Yellow
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm run dev" -WindowStyle Normal

    Write-Host ""
    Write-Host "Step 4: Installing frontend dependencies..." -ForegroundColor Yellow
    Set-Location ".."
    npm install
    if ($LASTEXITCODE -ne 0) {
        throw "Frontend dependencies installation failed!"
    }

    Write-Host ""
    Write-Host "Step 5: Starting frontend..." -ForegroundColor Yellow
    Start-Sleep -Seconds 3
    Start-Process powershell -ArgumentList "-NoExit", "-Command", "npm start" -WindowStyle Normal

    Write-Host ""
    Write-Host "========================================" -ForegroundColor Green
    Write-Host "    Application is starting up!" -ForegroundColor Green
    Write-Host "========================================" -ForegroundColor Green
    Write-Host ""
    Write-Host "Backend: http://localhost:5001" -ForegroundColor Cyan
    Write-Host "Frontend: http://localhost:3000" -ForegroundColor Cyan
    Write-Host ""
    Write-Host "Both servers are running in separate windows." -ForegroundColor White
    Write-Host "Close this window when you're done." -ForegroundColor White
    Write-Host ""

} catch {
    Write-Host "Error: $_" -ForegroundColor Red
    Write-Host ""
    Write-Host "Troubleshooting tips:" -ForegroundColor Yellow
    Write-Host "1. Make sure PostgreSQL is running" -ForegroundColor White
    Write-Host "2. Check your .env file configuration" -ForegroundColor White
    Write-Host "3. Verify database credentials" -ForegroundColor White
    Write-Host "4. Run commands manually if needed" -ForegroundColor White
}

Read-Host "Press Enter to exit"