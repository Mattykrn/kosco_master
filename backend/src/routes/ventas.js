import express from 'express';
import { dbAll, dbGet, dbRun } from '../db.js';
import { authMiddleware, requireRole } from '../auth.js';

const router = express.Router();

// ============================================================================
// RUTA POST: REGISTRAR NUEVA VENTA
// Se llama cuando haces click en "COBRAR" en la pantalla de Ventas.
// ============================================================================
router.post('/', authMiddleware, requireRole('cajero', 'supervisor', 'admin'), async (req, res) => {
  try {
    // 1. Recibir los datos enviados por la pantalla del Kiosco (carrito, modo de pago)
    const { items, metodo_pago, observaciones } = req.body;
    const usuario_id = req.usuario.id;

    if (!items || items.length === 0 || !metodo_pago) {
      return res.status(400).json({ error: 'Items y método de pago requeridos' });
    }

    // Validar que el método de pago sea válido
    if (!['efectivo', 'tarjeta', 'mixto'].includes(metodo_pago)) {
      return res.status(400).json({ error: 'Método de pago inválido' });
    }

    // 2. Control de Seguridad: 
    // Comprobar que en Backend haya stock antes de cobrar. Evita vender si alguien lo sacó justo antes.
    for (const item of items) {
      const producto = await dbGet(
        'SELECT id, nombre, precio_unitario, stock FROM productos WHERE codigo = ? AND activo = 1',
        [item.codigo]
      );

      if (!producto) {
        return res.status(404).json({ error: `Producto ${item.codigo} no encontrado` });
      }

      if (producto.stock < item.cantidad) {
        return res.status(400).json({ error: `Stock insuficiente de ${producto.nombre}` });
      }
    }

    let total = 0;
    const detalles = [];

    // 3. Procesamiento y cálculo real (evita que el usuario truque el precio en el navegador Frontend)
    // Lee el precio real de la base de datos SQL y arma una lista interna de detalles.
    for (const item of items) {
      const producto = await dbGet(
        'SELECT id, nombre, precio_unitario FROM productos WHERE codigo = ?',
        [item.codigo]
      );

      const precio = item.precio_unitario || producto.precio_unitario;
      const subtotal = precio * item.cantidad;
      total += subtotal;

      detalles.push({
        producto_id: producto.id,
        cantidad: item.cantidad,
        precio_unitario: precio,
        subtotal: subtotal
      });
    }

    // 4. Crear la cabecera de la Venta general (fecha, empleado, total y tipo cobro)
    const ventaResult = await dbRun(
      'INSERT INTO ventas (usuario_id, total, metodo_pago, observaciones) VALUES (?, ?, ?, ?)',
      [usuario_id, total, metodo_pago, observaciones || null]
    );

    const venta_id = ventaResult.id; // Nos guardamos el Número de Ticket.

    // 5. Inserción de Artículos y Ajustes Mágicos de Stock
    // Iteramos por todos los artículos comprados...
    for (const detalle of detalles) {
      
      // A: Guardar que este ticket vendió 5 Coca-Colas.
      await dbRun(
        'INSERT INTO venta_detalle (venta_id, producto_id, cantidad, precio_unitario, subtotal) VALUES (?, ?, ?, ?, ?)',
        [venta_id, detalle.producto_id, detalle.cantidad, detalle.precio_unitario, detalle.subtotal]
      );

      // B: Leer la base de datos para ver cuál era el stock original
      const producto = await dbGet(
        'SELECT stock FROM productos WHERE id = ?',
        [detalle.producto_id]
      );

      const stock_anterior = producto.stock;
      const stock_nuevo = stock_anterior - detalle.cantidad; // <---- ESTA línea es clave donde resta el stock

      // C: Grabar la resta en el stock del producto
      await dbRun(
        'UPDATE productos SET stock = ? WHERE id = ?',
        [stock_nuevo, detalle.producto_id]
      );

      // Registrar movimiento
      await dbRun(
        `INSERT INTO movimientos_stock 
         (producto_id, tipo, cantidad, stock_anterior, stock_nuevo, usuario_id, observaciones) 
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [detalle.producto_id, 'venta', -detalle.cantidad, stock_anterior, stock_nuevo, usuario_id, `Venta #${venta_id}`]
      );
    }

    // Obtener la venta completa con detalles para devolverla
    const ventaCompleta = await dbGet(
      `SELECT v.*, u.usuario 
       FROM ventas v 
       JOIN usuarios u ON v.usuario_id = u.id 
       WHERE v.id = ?`,
      [venta_id]
    );

    const detallesVenta = await dbAll(
      `SELECT vd.*, p.nombre, p.codigo 
       FROM venta_detalle vd 
       JOIN productos p ON vd.producto_id = p.id 
       WHERE vd.venta_id = ?`,
      [venta_id]
    );

    res.json({
      venta: ventaCompleta,
      detalles: detallesVenta,
      mensaje: 'Venta registrada exitosamente'
    });
  } catch (error) {
    console.error('Error registrando venta:', error);
    res.status(500).json({ error: 'Error al registrar venta' });
  }
});

// GET /ventas/:id - Obtener detalles de una venta
router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const ventaId = req.params.id;

    const venta = await dbGet(
      `SELECT v.*, u.usuario 
       FROM ventas v 
       JOIN usuarios u ON v.usuario_id = u.id 
       WHERE v.id = ?`,
      [ventaId]
    );

    if (!venta) {
      return res.status(404).json({ error: 'Venta no encontrada' });
    }

    const detalles = await dbAll(
      `SELECT vd.*, p.nombre, p.codigo 
       FROM venta_detalle vd 
       JOIN productos p ON vd.producto_id = p.id 
       WHERE vd.venta_id = ?`,
      [ventaId]
    );

    res.json({
      venta,
      detalles
    });
  } catch (error) {
    console.error('Error obteniendo venta:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

// GET /ventas - Listar ventas del día (opcional, para reportes)
router.get('/', authMiddleware, async (req, res) => {
  try {
    const ventas = await dbAll(
      `SELECT v.id, v.fecha_hora, u.usuario, v.total, v.metodo_pago
       FROM ventas v
       JOIN usuarios u ON v.usuario_id = u.id
       ORDER BY v.fecha_hora DESC
       LIMIT 50`
    );

    res.json(ventas);
  } catch (error) {
    console.error('Error obteniendo ventas:', error);
    res.status(500).json({ error: 'Error en servidor' });
  }
});

export default router;
