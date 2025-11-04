# Restart All Servers Script
# This script kills existing processes and starts fresh servers

Write-Host "`n=== MedConsult Server Restart ===" -ForegroundColor Cyan
Write-Host "Stopping existing Node processes..." -ForegroundColor Yellow

# Kill all node processes
try {
    Get-Process node -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue
    Write-Host "✓ Stopped existing Node processes" -ForegroundColor Green
} catch {
    Write-Host "✓ No existing Node processes to stop" -ForegroundColor Green
}

Start-Sleep -Seconds 2

Write-Host "`nStarting servers..." -ForegroundColor Yellow

# Start backend in new window
Write-Host "Starting Backend Server (Port 4000)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot\server'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 3

# Start frontend in new window
Write-Host "Starting Frontend Server (Port 5173/5174)..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$PSScriptRoot'; npm run dev" -WindowStyle Normal

Start-Sleep -Seconds 2

Write-Host "`n✓ Servers starting in new windows!" -ForegroundColor Green
Write-Host "`nBackend: http://localhost:4000" -ForegroundColor White
Write-Host "Frontend: http://localhost:5174 (or 5173)" -ForegroundColor White
Write-Host "`nWait 10-15 seconds for servers to fully start..." -ForegroundColor Yellow
Write-Host "Then open http://localhost:5174 in your browser`n" -ForegroundColor White

# Keep this window open
Write-Host "Press any key to close this window..." -ForegroundColor Gray
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")
