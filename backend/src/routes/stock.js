import express from 'express';
import { dbGet, dbRun } from '../db.js';
import { authMiddleware, requireRole } from '../auth.js';

const router = express.Router();

// POST /stock/reponer - Reposición de stock
router.post('/reponer', authMiddleware, requireRole('supervisor', 'admin'), async (req, res) => {
  try {
    const { producto_id, cantidad, observaciones } = req.body;
    const usuario_id = req.usuario.id;

    if (!producto_id || !cantidad || cantidad <= 0) {
      return res.status(400).json({ error: 'ID producto y cantidad mayor a 0 requeridos' });
    }

    // Obtener producto
    const producto = await dbGet(
      'SELECT id, nombre, stock FROM productos WHERE id = ? AND activo = 1',
      [producto_id]
    );

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const stock_anterior = producto.stock;
    const stock_nuevo = stock_anterior + cantidad;

    // Actualizar stock
    await dbRun(
      'UPDATE productos SET stock = ? WHERE id = ?',
      [stock_nuevo, producto_id]
    );

    // Registrar movimiento
    await dbRun(
      `INSERT INTO movimientos_stock 
       (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, usuario_id, observaciones) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [producto_id, 'compra', cantidad, stock_anterior, stock_nuevo, usuario_id, observaciones || 'Reposición de stock']
    );

    res.json({
      producto: {
        id: producto.id,
        nombre: producto.nombre,
        stock_anterior,
        stock_nuevo
      },
      mensaje: `Stock actualizado: antes ${stock_anterior}, ahora ${stock_nuevo}`
    });
  } catch (error) {
    console.error('Error en reposición:', error);
    res.status(500).json({ error: 'Error al actualizar stock' });
  }
});

// POST /stock/ajuste - Ajuste manual de stock (solo admin)
router.post('/ajuste', authMiddleware, requireRole('admin'), async (req, res) => {
  try {
    const { producto_id, stock_nuevo, observaciones } = req.body;
    const usuario_id = req.usuario.id;

    if (!producto_id || stock_nuevo === undefined || stock_nuevo < 0) {
      return res.status(400).json({ error: 'ID producto y stock válido requeridos' });
    }

    // Obtener producto
    const producto = await dbGet(
      'SELECT id, nombre, stock FROM productos WHERE id = ? AND activo = 1',
      [producto_id]
    );

    if (!producto) {
      return res.status(404).json({ error: 'Producto no encontrado' });
    }

    const stock_anterior = producto.stock;
    const cantidad = stock_nuevo - stock_anterior;

    // Actualizar stock
    await dbRun(
      'UPDATE productos SET stock = ? WHERE id = ?',
      [stock_nuevo, producto_id]
    );

    // Registrar movimiento
    await dbRun(
      `INSERT INTO movimientos_stock 
       (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, usuario_id, observaciones) 
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [producto_id, 'ajuste', cantidad, stock_anterior, stock_nuevo, usuario_id, observaciones || 'Ajuste de stock']
    );

    res.json({
      producto: {
        id: producto.id,
        nombre: producto.nombre,
        stock_anterior,
        stock_nuevo
      },
      mensaje: `Stock ajustado: ${stock_anterior} → ${stock_nuevo}`
    });
  } catch (error) {
    console.error('Error en ajuste:', error);
    res.status(500).json({ error: 'Error al ajustar stock' });
  }
});

export default router;
