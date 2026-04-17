@echo off
setlocal
cd /d "%~dp0"

echo.
echo ====================================
echo    INICIANDO KIOSCO POS...
echo ====================================
echo.
echo No cierres las ventanas negras que apareceran, son los motores del sistema.
echo.

where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js no esta instalado.
    echo Descargalo de: https://nodejs.org/
    pause
    exit /b 1
)

if not exist backend\node_modules (
    echo [BACKEND] Instalando dependencias...
    call npm --prefix backend install
)

if not exist frontend\node_modules (
    echo [FRONTEND] Instalando dependencias...
    call npm --prefix frontend install
)

echo [BACKEND] Preparando base de datos...
call npm --prefix backend run init-db

REM Inicia backend en nueva ventana
start "Kiosco Backend" cmd /k "cd /d %~dp0backend && npm run dev"

REM Inicia frontend en nueva ventana
start "Kiosco Frontend" cmd /k "cd /d %~dp0frontend && npm run dev"

echo Esperando a que los motores arranquen...
timeout /t 4 /nobreak > nul

echo Abriendo en tu navegador...
start http://localhost:3000

echo.
echo Sistema listo. Puedes minimizar esta ventana.
pause
