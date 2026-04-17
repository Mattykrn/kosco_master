@echo off
echo.
echo ====================================
echo    KIOSCO POS - SISTEMA COMPLETO
echo ====================================
echo.

REM Verificar si Node está instalado
where node >nul 2>nul
if %ERRORLEVEL% NEQ 0 (
    echo ERROR: Node.js no está instalado
    echo Descargalo de: https://nodejs.org/
    pause
    exit /b 1
)

echo ✓ Node.js detectado
echo.

REM Ir a backend
cd backend
if not exist node_modules (
    echo.
    echo [BACKEND] Instalando dependencias...
    call npm install
)

echo.
echo [BACKEND] Inicializando base de datos...
call npm run init-db

echo.
echo ====================================
echo    BACKEND LISTO EN PUERTO 3001
echo ====================================
echo.
echo Inicia backend con: npm run dev
echo.

REM Ir a frontend
cd ..\frontend
if not exist node_modules (
    echo.
    echo [FRONTEND] Instalando dependencias...
    call npm install
)

echo.
echo ====================================
echo    FRONTEND LISTO EN PUERTO 3000
echo ====================================
echo.
echo Inicia frontend con: npm run dev
echo.

echo Abre 2 terminales:
echo   Terminal 1: cd backend && npm run dev
echo   Terminal 2: cd frontend && npm run dev
echo.
pause
