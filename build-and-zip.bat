@echo off
echo =========================================
echo  Building KFPL Admin Production Bundle...
echo =========================================
call npm run build

if %ERRORLEVEL% NEQ 0 (
    echo.
    echo [ERROR] Build failed! Please check the errors above.
    pause
    exit /b %ERRORLEVEL%
)

echo.
echo =========================================
echo  Zipping dist directory to dist.zip...
echo =========================================
powershell -Command "Compress-Archive -Path dist\* -DestinationPath dist.zip -Force"

if %ERRORLEVEL% EQU 0 (
    echo.
    echo [SUCCESS] dist.zip created successfully in the project root!
    echo Location: %~dp0dist.zip
) else (
    echo.
    echo [ERROR] Failed to create zip file.
)
