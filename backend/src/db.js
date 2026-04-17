import fs from "fs";
import path from "path";
import sqlite3 from "sqlite3";

const sqlite3Verbose = sqlite3.verbose();

// Instancia única de la base de datos (Patrón Singleton) para no abrir varias conexiones
let db = null;

function resolveDbPath() {
  const configuredPath = process.env.DB_PATH || "./db/kiosco.db";
  const absolutePath = path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(process.cwd(), configuredPath);

  fs.mkdirSync(path.dirname(absolutePath), { recursive: true });
  return absolutePath;
}

// =========================================================================
// OBTENER CONEXIÓN
// =========================================================================
// Esta función carga el archivo kiosco.db. Si no existe, SQLite lo crea automáticamente.
export function getDB() {
  if (!db) {
    db = new sqlite3Verbose.Database(resolveDbPath());
  }
  return db;
}

// =========================================================================
// INICIALIZADOR DE TABLAS (ESTRUCTURA DE BD)
// =========================================================================
// Aquí se crean físicamente las tablas la primera vez que inicia el backend.
// NOTA IMPORTANTE: Si un día quieres agregarle un nuevo dato a los productos (ej: "marca TEXT"),
// deberías agregarlo a la consulta de abajo y correr ALTER TABLE en tu SQL o borrar y crear la BD.
export function initDB() {
  return new Promise((resolve, reject) => {
    const database = getDB();

    database.serialize(() => {
      // 1. Tabla de Usuarios (Para iniciar sesión de Cajeros/Admins)
      database.run(
        `
        CREATE TABLE IF NOT EXISTS usuarios (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          usuario TEXT UNIQUE NOT NULL,
          contrasena_hash TEXT NOT NULL,
          rol TEXT NOT NULL CHECK(rol IN ('cajero', 'supervisor', 'admin')),
          activo INTEGER DEFAULT 1
        )
      `,
        (err) => {
          if (err && !err.message.includes("already exists"))
            console.error("Error creando usuarios:", err);
        },
      );

      // 2. Tabla de Productos (Tu stock y precios)
      database.run(
        `
        CREATE TABLE IF NOT EXISTS productos (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          codigo TEXT UNIQUE NOT NULL,
          nombre TEXT NOT NULL,
          precio_unitario REAL NOT NULL,
          tipo_venta TEXT CHECK(tipo_venta IN ('unidad', 'peso', 'pack')),
          stock REAL NOT NULL DEFAULT 0,
          activo INTEGER DEFAULT 1
        )
      `,
        (err) => {
          if (err && !err.message.includes("already exists"))
            console.error("Error creando productos:", err);
        },
      );

      // Tabla ventas
      database.run(
        `
        CREATE TABLE IF NOT EXISTS ventas (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          fecha_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
          usuario_id INTEGER NOT NULL,
          total REAL NOT NULL,
          metodo_pago TEXT CHECK(metodo_pago IN ('efectivo', 'tarjeta', 'mixto')),
          observaciones TEXT,
          FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
        )
      `,
        (err) => {
          if (err && !err.message.includes("already exists"))
            console.error("Error creando ventas:", err);
        },
      );

      // Tabla venta_detalle
      database.run(
        `
        CREATE TABLE IF NOT EXISTS venta_detalle (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          venta_id INTEGER NOT NULL,
          producto_id INTEGER NOT NULL,
          cantidad REAL NOT NULL,
          precio_unitario REAL NOT NULL,
          subtotal REAL NOT NULL,
          FOREIGN KEY(venta_id) REFERENCES ventas(id),
          FOREIGN KEY(producto_id) REFERENCES productos(id)
        )
      `,
        (err) => {
          if (err && !err.message.includes("already exists"))
            console.error("Error creando venta_detalle:", err);
        },
      );

      // Tabla movimientos_stock
      database.run(
        `
        CREATE TABLE IF NOT EXISTS movimientos_stock (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          producto_id INTEGER NOT NULL,
          tipo TEXT CHECK(tipo IN ('venta', 'compra', 'ajuste')),
          cantidad REAL NOT NULL,
          stock_anterior REAL NOT NULL,
          stock_nuevo REAL NOT NULL,
          fecha_hora DATETIME DEFAULT CURRENT_TIMESTAMP,
          usuario_id INTEGER NOT NULL,
          observaciones TEXT,
          FOREIGN KEY(producto_id) REFERENCES productos(id),
          FOREIGN KEY(usuario_id) REFERENCES usuarios(id)
        )
      `,
        (err) => {
          if (err && !err.message.includes("already exists"))
            console.error("Error creando movimientos_stock:", err);
        },
      );
    });

    database.all(
      "SELECT name FROM sqlite_master WHERE type='table'",
      (err, rows) => {
        if (err) {
          reject(err);
        } else {
          resolve(rows);
          console.log("✓ Base de datos inicializada correctamente");
        }
      },
    );
  });
}

// =========================================================================
// FUNCIONES AUXILIARES DE CONSULTA (PROMESAS)
// =========================================================================
// Estas funciones se exportan para que otros archivos (ej: ventas.js) puedan interactuar
// con la base de datos sin escribir todo el código de sqlite repetidas veces.

/**
 * dbRun: Sirve para ejecutar sentencias de escritura (INSERT, UPDATE, DELETE).
 * Retorna el ID del último registro insertado.
 */
export function dbRun(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.run(sql, params, function (err) {
      if (err) reject(err);
      else resolve({ id: this.lastID, changes: this.changes });
    });
  });
}

/**
 * dbGet: Sirve para realizar búsquedas donde solo esperas que devuelva UN ÚNICO registro.
 * Ej: Buscar un producto por su código de barras específico.
 */
export function dbGet(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.get(sql, params, (err, row) => {
      if (err) reject(err);
      else resolve(row);
    });
  });
}

/**
 * dbAll: Sirve para traer TODOS los registros que coincidan con la búsqueda.
 * Ej: Traer el listado de resultados cuando buscas "Coca Cola" o quieres ver todo tu stock.
 */
export function dbAll(sql, params = []) {
  return new Promise((resolve, reject) => {
    const database = getDB();
    database.all(sql, params, (err, rows) => {
      if (err) reject(err);
      else resolve(rows || []);
    });
  });
}

export function closeDB() {
  return new Promise((resolve, reject) => {
    if (db) {
      db.close((err) => {
        if (err) reject(err);
        else resolve();
      });
    } else {
      resolve();
    }
  });
}
