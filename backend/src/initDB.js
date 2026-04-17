import { initDB, dbRun, closeDB } from './db.js';
import bcrypt from 'bcryptjs';

async function setupDatabase() {
  try {
    console.log('Inicializando base de datos...');
    await initDB();

    // Agregar usuarios de prueba
    console.log('Insertando usuarios de prueba...');
    
    const passwordCajero = await bcrypt.hash('1234', 10);
    const passwordSupervisor = await bcrypt.hash('4321', 10);
    const passwordAdmin = await bcrypt.hash('admin123', 10);

    await dbRun(
      'INSERT OR IGNORE INTO usuarios (usuario, contrasena_hash, rol) VALUES (?, ?, ?)',
      ['cajero1', passwordCajero, 'cajero']
    );

    await dbRun(
      'INSERT OR IGNORE INTO usuarios (usuario, contrasena_hash, rol) VALUES (?, ?, ?)',
      ['supervisor', passwordSupervisor, 'supervisor']
    );

    await dbRun(
      'INSERT OR IGNORE INTO usuarios (usuario, contrasena_hash, rol) VALUES (?, ?, ?)',
      ['admin', passwordAdmin, 'admin']
    );

    // Agregar productos de ejemplo
    console.log('Insertando productos de ejemplo...');
    
    const productos = [
      ['7790150041652', 'Coca Cola 2.25L', 2500, 'unidad', 50],
      ['7790150041645', 'Coca Cola Zero 2.25L', 2500, 'unidad', 35],
      ['7790150017023', 'Agua Mineral 1.5L', 1200, 'unidad', 80],
      ['7790150024000', 'Cerveza Quilmes 1L', 2800, 'unidad', 20],
      ['7790004009702', 'Galletas Marinela 140g', 800, 'unidad', 100],
      ['7790310003005', 'Leche Larga Vida 1L', 2000, 'unidad', 45],
      ['7790980000024', 'Pan de Molde Bimbo', 2200, 'unidad', 30],
      ['7790160061007', 'Café Nescafé 100g', 3500, 'unidad', 15],
      ['7790380045902', 'Aceite Cocinero 1.5L', 4500, 'unidad', 25],
      ['7790940076001', 'Azúcar 1kg', 2200, 'unidad', 40]
    ];

    for (const [codigo, nombre, precio, tipo, stock] of productos) {
      await dbRun(
        'INSERT OR IGNORE INTO productos (codigo, nombre, precio_unitario, tipo_venta, stock) VALUES (?, ?, ?, ?, ?)',
        [codigo, nombre, precio, tipo, stock]
      );
    }

    console.log('✓ Base de datos configurada exitosamente');
    console.log('');
    console.log('Usuarios de prueba:');
    console.log('  Cajero: cajero1 / 1234');
    console.log('  Supervisor: supervisor / 4321');
    console.log('  Admin: admin / admin123');
    
    await closeDB();
    process.exit(0);
  } catch (error) {
    console.error('Error configurando base de datos:', error);
    process.exit(1);
  }
}

setupDatabase();
