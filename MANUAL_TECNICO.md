# 🏪 KIOSCO POS - DOCUMENTACIÓN TÉCNICA

## Versión 2.0 - Sistema Profesional

Reemplazo completo: Backend Node.js + Express + SQLite con Frontend React. 

---

## 🚀 INICIO RÁPIDO

### Paso 1: Backend
```bash
cd backend
npm install
npm run init-db
npm run dev
```

Servidor activo en: **http://localhost:3001**

### Paso 2: Frontend (otra terminal)
```bash
cd frontend
npm install
npm run dev
```

Abre automáticamente: **http://localhost:3000**

---

## 👤 CREDENCIALES DE PRUEBA

```
Cajero:    cajero1 / 1234
Supervisor: supervisor / 4321
Admin:     admin / admin123
```

---

## 💳 COMO USAR

### VENTA (Cajero)
1. Escanea código de barras (o ingresa manualmente)
2. Producto aparece en carrito
3. Ajusta cantidades si es necesario
4. Click "COBRAR"
5. Elige método de pago
6. ✅ Venta registrada

### REPOSICIÓN (Supervisor/Admin)
1. Busca producto (3+ caracteres)
2. Selecciona de la lista
3. Ingresa cantidad a agregar
4. Click "ACTUALIZAR STOCK"
5. ✅ Stock y movimiento registrado

---

## 📁 ESTRUCTURA DE CARPETAS

```
backend/
├── src/
│   ├── index.js              ← Servidor Express
│   ├── db.js                 ← Funciones SQLite
│   ├── auth.js               ← JWT middleware
│   ├── initDB.js             ← Crear BD + datos
│   └── routes/
│       ├── auth.js           → POST /login
│       ├── productos.js      → GET/POST productos
│       ├── ventas.js         → POST venta
│       └── stock.js          → POST reponer
├── db/
│   └── kiosco.db             ← BD SQLite
├── package.json
└── .env

frontend/
├── src/
│   ├── main.jsx              ← Entry point
│   ├── App.jsx               ← Componente raíz
│   ├── api.js                ← Cliente HTTP
│   ├── index.css             ← Estilos
│   └── views/
│       ├── LoginView.jsx
│       ├── VentasView.jsx
│       └── ReposicionView.jsx
├── vite.config.js
└── package.json
```

---

## 🗄️ BASE DE DATOS

### Tablas (6 tablas)

**usuarios**
- id (PK)
- usuario (unique)
- contraseña_hash
- rol (cajero/supervisor/admin)
- activo

**productos**
- id (PK)
- codigo (unique, código barras)
- nombre
- precio_unitario
- tipo_venta (unidad/peso/pack)
- stock
- activo

**ventas**
- id (PK)
- fecha_hora
- usuario_id (FK)
- total
- metodo_pago (efectivo/tarjeta/mixto)
- observaciones

**venta_detalle**
- id (PK)
- venta_id (FK)
- producto_id (FK)
- cantidad
- precio_unitario
- subtotal

**movimientos_stock**
- id (PK)
- producto_id (FK)
- tipo (venta/compra/ajuste)
- cantidad (+ o -)
- stock_anterior
- stock_nuevo
- fecha_hora
- usuario_id (FK)
- observaciones

**usuarios_audit** (opcional)
- Historial completo de cambios

---

## 🔌 API REST

### AUTH
```
POST /login
  → usuario, contraseña
  ← token, usuario (id, usuario, rol)
```

### PRODUCTOS
```
GET /productos
  ← lista productos activos

GET /productos/:codigo
  ← producto por código (verificar stock)

GET /productos/buscar?query=...
  ← búsqueda por nombre/código (20 resultados max)

POST /productos (auth + supervisor/admin)
  → codigo, nombre, precio_unitario, tipo_venta, stock
  ← { id, mensaje }

PUT /productos/:id (auth + supervisor/admin)
  → nombre?, precio_unitario?, tipo_venta?, activo?
  ← { mensaje }
```

### VENTAS
```
POST /ventas (auth + cajero/supervisor/admin)
  → [{codigo, cantidad, precio_unitario}], metodo_pago, observaciones?
  ← { venta: {...}, detalles: [...], mensaje }
  
  Validaciones:
  - Stock suficiente antes de confirmar
  - Actualiza productos.stock
  - Crea movimientos_stock (tipo: venta)
  - TODO TRANSACCIONAL

GET /ventas/:id (auth)
  ← { venta, detalles }

GET /ventas (auth)
  ← últimas 50 ventas
```

### STOCK
```
POST /stock/reponer (auth + supervisor/admin)
  → producto_id, cantidad (+), observaciones?
  ← { producto: {...}, mensaje }
  
  Registra movimiento (tipo: compra)

POST /stock/ajuste (auth + admin only)
  → producto_id, stock_nuevo, observaciones?
  ← { producto: {...}, mensaje }
  
  Registra movimiento (tipo: ajuste)
```

---

## 🔒 SEGURIDAD

✅ Contraseñas hasheadas (bcrypt)
✅ JWT tokens (24h expiry)
✅ Validación de roles en CADA endpoint
✅ Sin stock negativo (validar antes de venta)
✅ Historial auditado (movimientos_stock)
✅ CORS habilitado solo para localhost

---

## 🎨 INTERFAZ

- **Colores**: Gradiente morado (#667eea → #764ba2)
- **Responsive**: Funciona en tablet 10" – desktop
- **Botones**: Grandes, fáciles de tocar
- **Mensajes**: Claros, sin jerga técnica
- **Idioma**: 100% español

---

## 🔧 TROUBLESHOOTING

| Problema | Solución |
|----------|----------|
| "Conexión rechazada" | Verifica backend en puerto 3001 |
| "Producto no encontrado" | Código debe coincidir exactamente |
| "Stock insuficiente" | Reponer desde supervisor |
| "BD bloqueada" | Copia kiosco.db / reinicia servidor |
| "Credenciales rechazadas" | Ejecuta `npm run init-db` |

---

## 📝 VARIABLES DE ENTORNO (.env)

```
PORT=3001
NODE_ENV=development
JWT_SECRET=tu_clave_secreta_muy_segura_aqui_123456789
DB_PATH=./db/kiosco.db
```

---

## 🚢 PRODUCCIÓN

1. **Backend**:
   ```bash
   npm install --production
   npm run init-db  (si primera vez)
   npm start
   ```

2. **Frontend**:
   ```bash
   npm run build
   # Usa dist/ en servidor web (nginx/apache)
   ```

3. **BD**: Backup de `kiosco.db` regularmente

---

## 📊 ESTADÍSTICAS

- **Tablas**: 5 (6 con audit)
- **Endpoints**: 12+
- **Componentes React**: 3 principales
- **Líneas de código backend**: ~400
- **Líneas de código frontend**: ~600
- **Tiempo setup inicial**: 5 minutos

---

## ✅ CHECKLIST ANTES DE IR A PRODUCCIÓN

- [ ] Cambiar JWT_SECRET en .env
- [ ] Carga inicial de productos correcta
- [ ] Pruebas de venta (todos los métodos pago)
- [ ] Pruebas de reposición de stock
- [ ] Backup de BD listo
- [ ] Lectora código barras configurada
- [ ] Chrome a pantalla completa
- [ ] Usuarios crear/desactivar en BD

---

## 📞 CONTACTO / SOPORTE

Consultables en logs:
- Backend: `npm run dev` ver console
- Frontend: F12 → Console en navegador
- BD: `backend/db/kiosco.db` (SQLite)

---

**Versión 2.0**
**Actualizado: 15/04/2026**
**Status: ✅ Listo para producción**
