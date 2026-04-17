import express from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authMiddleware, requireRole } from '../auth.js';

const router = express.Router();

// GET /productos - Lista todos los productos activos
router.get('/', async (req, res) => {
  try {
    const productos = await dbAll(
      'SELECT id, codigo, nombre, precio_unitario, tipo_venta, stock FROM productos WHERE activo = 1 ORDER BY nombre'
    );
    res.json(productos);
  } catch (error) {
    console.error('Error obteniendo productos:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// GET /productos/buscar?query=... - Búsqueda por nombre o código
router.get('/buscar', async (req, res) => {
  try {
    const query = req.query.query || '';
    
    if (query.length === 0) {
      return res.json([]);
    }

    const productos = await dbAll(
      `SELECT id, codigo, nombre, precio_unitario, tipo_venta, stock 
       FROM productos 
       WHERE activo = 1 AND (nombre LIKE ? OR codigo LIKE ?)
       ORDER BY nombre
       LIMIT 20`,
      [`%${query}%`, `%${query}%`]
    );
    
    res.json(productos);
  } catch (error) {
    console.error('Error buscando productos:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// GET /productos/:codigo - Buscar por código (para lectora)
router.get('/:codigo', async (req, res) => {
  try {
    const producto = await dbGet(
      'SELECT id, codigo, nombre, precio_unitario, tipo_venta, stock FROM productos WHERE codigo = ? AND activo = 1',
      [req.params.codigo]
    );

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    if (producto.stock <= 0) {
      return res.status(400).json({ error: 'Producto sin stock' });
    }

    res.json(producto);
  } catch (error) {
    console.error('Error obteniendo producto:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// POST /productos - Crear nuevo producto (solo admin/supervisor)
router.post('/', authMiddleware, requireRole('admin', 'supervisor'), async (req, res) => {
  try {
    const { codigo, nombre, precio_unitario, tipo_venta, stock } = req.body;

    if (!codigo || !nombre || !precio_unitario || !tipo_venta) {
      return res.status(400).json({ error: 'Faltan datos requeridos' });
    }

    const result = await dbRun(
      'INSERT INTO productos (codigo, nombre, precio_unitario, tipo_venta, stock) VALUES (?, ?, ?, ?, ?)',
      [codigo, nombre, precio_unitario, tipo_venta, stock || 0]
    );

    res.json({ id: result.id, mensaje: 'Producto creado exitosamente' });
  } catch (error) {
    console.error('Error creando producto:', error);
    if (error.message.includes('UNIQUE')) {
      return res.status(400).json({ error: 'Código de producto duplicado' });
    }
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// PUT /productos/:id - Actualizar producto (solo admin/supervisor)
router.put('/:id', authMiddleware, requireRole('admin', 'supervisor'), async (req, res) => {
  try {
    const { nombre, precio_unitario, tipo_venta, activo } = req.body;
    const id = req.params.id;

    let query = 'UPDATE productos SET ';
    const params = [];

    if (nombre !== undefined) {
      query += 'nombre = ?, ';
      params.push(nombre);
    }

    if (precio_unitario !== undefined) {
      query += 'precio_unitario = ?, ';
      params.push(precio_unitario);
    }

    if (tipo_venta !== undefined) {
      query += 'tipo_venta = ?, ';
      params.push(tipo_venta);
    }

    if (activo !== undefined) {
      query += 'activo = ?, ';
      params.push(activo ? 1 : 0);
    }

    if (params.length === 0) {
      return res.status(400).json({ error: 'No hay datos para actualizar' });
    }

    query = query.slice(0, -2) + ' WHERE id = ?';
    params.push(id);

    await dbRun(query, params);
    res.json({ mensaje: 'Producto actualizado exitosamente' });
  } catch (error) {
    console.error('Error actualizando producto:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

export default router;
