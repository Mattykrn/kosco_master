#!/bin/bash

echo ""
echo "===================================="
echo "   KIOSCO POS - SISTEMA COMPLETO"
echo "===================================="
echo ""

# Verificar si Node está instalado
if ! command -v node &> /dev/null; then
    echo "ERROR: Node.js no está instalado"
    echo "Descargalo de: https://nodejs.org/"
    exit 1
fi

echo "✓ Node.js detectado"
echo ""

# Ir a backend
cd backend

if [ ! -d "node_modules" ]; then
    echo "[BACKEND] Instalando dependencias..."
    npm install
fi

echo ""
echo "[BACKEND] Inicializando base de datos..."
npm run init-db

echo ""
echo "===================================="
echo "   BACKEND LISTO EN PUERTO 3001"
echo "===================================="
echo ""
echo "Inicia backend con: npm run dev"
echo ""

# Ir a frontend
cd ../frontend

if [ ! -d "node_modules" ]; then
    echo ""
    echo "[FRONTEND] Instalando dependencias..."
    npm install
fi

echo ""
echo "===================================="
echo "   FRONTEND LISTO EN PUERTO 3000"
echo "===================================="
echo ""
echo "Inicia frontend con: npm run dev"
echo ""

echo "Abre 2 terminales:"
echo "  Terminal 1: cd backend && npm run dev"
echo "  Terminal 2: cd frontend && npm run dev"
echo ""
