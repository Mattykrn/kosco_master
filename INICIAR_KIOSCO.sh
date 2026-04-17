#!/bin/bash
set -e

ROOT_DIR="$(cd "$(dirname "$0")" && pwd)"
BACKEND_PID=""
FRONTEND_PID=""

cleanup() {
  echo ""
  echo "Apagando el Kiosco..."
  [ -n "$BACKEND_PID" ] && kill "$BACKEND_PID" 2>/dev/null || true
  [ -n "$FRONTEND_PID" ] && kill "$FRONTEND_PID" 2>/dev/null || true
}

trap cleanup INT TERM EXIT

echo ""
echo "===================================="
echo "   INICIANDO KIOSCO POS..."
echo "===================================="
echo ""

if ! command -v node >/dev/null 2>&1; then
  echo "ERROR: Node.js no está instalado."
  exit 1
fi

if [ ! -d "$ROOT_DIR/backend/node_modules" ]; then
  echo "[BACKEND] Instalando dependencias..."
  npm --prefix "$ROOT_DIR/backend" install
fi

if [ ! -d "$ROOT_DIR/frontend/node_modules" ]; then
  echo "[FRONTEND] Instalando dependencias..."
  npm --prefix "$ROOT_DIR/frontend" install
fi

mkdir -p "$ROOT_DIR/backend/db"

echo "[BACKEND] Preparando base de datos..."
npm --prefix "$ROOT_DIR/backend" run init-db

echo "[BACKEND] Iniciando servidor..."
npm --prefix "$ROOT_DIR/backend" run dev > "$ROOT_DIR/backend.log" 2>&1 &
BACKEND_PID=$!

echo "[FRONTEND] Iniciando interfaz..."
npm --prefix "$ROOT_DIR/frontend" run dev > "$ROOT_DIR/frontend.log" 2>&1 &
FRONTEND_PID=$!

echo ""
echo "Sistema disponible en http://localhost:3000"
echo "Logs: backend.log y frontend.log"
echo "Presiona Ctrl+C para detenerlo."

if command -v xdg-open >/dev/null 2>&1; then
  xdg-open http://localhost:3000/ >/dev/null 2>&1 || true
fi

wait
