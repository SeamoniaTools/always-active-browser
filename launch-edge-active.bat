@echo off
echo Closing existing Microsoft Edge processes so flags take effect...
taskkill /IM msedge.exe /F >nul 2>&1
timeout /t 2 /nobreak >nul

set "EDGE_PATH=C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE_PATH%" set "EDGE_PATH=C:\Program Files\Microsoft\Edge\Application\msedge.exe"

if not exist "%EDGE_PATH%" (
    echo ERROR: msedge.exe not found!
    pause
    exit /b 1
)

echo Starting Microsoft Edge without background throttling...
start "" "%EDGE_PATH%" --disable-background-timer-throttling --disable-backgrounding-occluded-windows --disable-renderer-backgrounding --disable-features=CalculateNativeWinOcclusion,IntensiveWakeUpThrottling
exit /b 0