import { useState, useEffect, useRef } from 'react';
import { buscarProductosCodigo, registrarVenta } from '../api';

export default function VentasView({ usuario }) {
  const [carrito, setCarrito] = useState([]);
  const [codigoInput, setCodigoInput] = useState('');
  const [error, setError] = useState('');
  const [mensaje, setMensaje] = useState('');
  const [cargando, setCargando] = useState(false);
  const [mostrarModal, setMostrarModal] = useState(false);
  const [metodoPago, setMetodoPago] = useState('efectivo');
  const [ticket, setTicket] = useState(null);
  const inputRef = useRef(null);
  
  // Estados para el escáner y cantidad
  const [productoEscaneado, setProductoEscaneado] = useState(null);
  const [cantidadEscaneada, setCantidadEscaneada] = useState('');
  const cantidadRef = useRef(null);

  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleCodigoEnter = async (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      
      if (!codigoInput.trim()) return;

      setError('');
      setCargando(true);

      try {
        const producto = await buscarProductosCodigo(codigoInput.trim());
        setProductoEscaneado(producto);
        setCantidadEscaneada('1');
        setCodigoInput('');
        setTimeout(() => {
          if (cantidadRef.current) {
            cantidadRef.current.focus();
            cantidadRef.current.select();
          }
        }, 50);
      } catch (err) {
        setError(err.message);
        if (inputRef.current) inputRef.current.focus();
      } finally {
        setCargando(false);
      }
    }
  };

  const confirmarCantidad = () => {
    const cantidad = parseInt(cantidadEscaneada) || 0;
    if (cantidad <= 0) {
      setError('Cantidad inválida');
      return;
    }
    
    const existente = carrito.find(item => item.id === productoEscaneado.id);
    
    if (existente) {
      setCarrito(carrito.map(item =>
        item.id === productoEscaneado.id
          ? { ...item, cantidad: item.cantidad + cantidad }
          : item
      ));
    } else {
      setCarrito([...carrito, {
        ...productoEscaneado,
        cantidad: cantidad
      }]);
    }

    setMensaje(`✓ ${productoEscaneado.nombre} agregado`);
    setTimeout(() => setMensaje(''), 2000);
    setProductoEscaneado(null);
    setCantidadEscaneada('');
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 50);
  };

  const actualizarCantidad = (id, cantidad) => {
    if (cantidad <= 0) {
      setCarrito(carrito.filter(item => item.id !== id));
    } else {
      setCarrito(carrito.map(item =>
        item.id === id
          ? { ...item, cantidad }
          : item
      ));
    }
  };

  const removerProducto = (id) => {
    setCarrito(carrito.filter(item => item.id !== id));
  };

  const calcularTotal = () => {
    return carrito.reduce((sum, item) => sum + (item.precio_unitario * item.cantidad), 0);
  };

  const handleCobrar = () => {
    if (carrito.length === 0) {
      setError('El carrito está vacío');
      return;
    }
    setMostrarModal(true);
  };

  const procesarVenta = async () => {
    setCargando(true);
    setError('');

    try {
      const items = carrito.map(item => ({
        codigo: item.codigo,
        cantidad: item.cantidad,
        precio_unitario: item.precio_unitario
      }));

      const resultado = await registrarVenta(items, metodoPago, '');
      
      setTicket(resultado);
      setCarrito([]);
      setCodigoInput('');
      setMostrarModal(false);
      
      setTimeout(() => {
        setTicket(null);
      }, 5000);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const cancelarVenta = () => {
    if (carrito.length > 0 && !window.confirm('¿Descartar venta?')) {
      return;
    }
    setCarrito([]);
    setCodigoInput('');
    setError('');
    setMensaje('');
    if (inputRef.current) inputRef.current.focus();
  };

  const total = calcularTotal();

  return (
    <div className="view-container">
      {error && <div className="alert alert-error">{error}</div>}
      {mensaje && <div className="alert alert-success">{mensaje}</div>}

      {ticket && (
        <div className="card" style={{ background: '#e8f5e9', borderLeft: '4px solid #4caf50' }}>
          <h2>✓ Venta Registrada</h2>
          <p><strong>Ticket:</strong> #{ticket.venta.id}</p>
          <p><strong>Total:</strong> ${ticket.venta.total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
          <p><strong>Método:</strong> {ticket.venta.metodo_pago.toUpperCase()}</p>
          <p><strong>Cajero:</strong> {ticket.venta.usuario}</p>
        </div>
      )}

      <div className="card">
        <h2>Lector de Código de Barras</h2>
        <div className="input-group">
          <label htmlFor="codigo">Escanee o ingrese código:</label>
          <input
            ref={inputRef}
            id="codigo"
            type="text"
            className="input"
            value={codigoInput}
            onChange={(e) => setCodigoInput(e.target.value)}
            onKeyPress={handleCodigoEnter}
            placeholder="Escanee un código de barras..."
            disabled={cargando || !!ticket}
            autoFocus
          />
        </div>
      </div>

      {carrito.length > 0 && (
        <>
          <div className="card">
            <h3>Carrito ({carrito.length} item{carrito.length !== 1 ? 's' : ''})</h3>
            <div style={{ marginTop: '15px' }}>
              {carrito.map(item => (
                <div key={item.id} className="cart-item">
                  <div className="cart-item-info">
                    <div className="cart-item-name">{item.nombre}</div>
                    <div className="cart-item-price">{item.codigo}</div>
                  </div>
                  <div className="cart-item-controls">
                    <button
                      className="button button-secondary button-small"
                      onClick={() => actualizarCantidad(item.id, item.cantidad - 1)}
                    >
                      −
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.cantidad}
                      onChange={(e) => actualizarCantidad(item.id, parseInt(e.target.value) || 1)}
                      className="quantity-input"
                    />
                    <button
                      className="button button-secondary button-small"
                      onClick={() => actualizarCantidad(item.id, item.cantidad + 1)}
                    >
                      +
                    </button>
                    <span style={{ minWidth: '80px', textAlign: 'right', fontWeight: 'bold' }}>
                      ${(item.precio_unitario * item.cantidad).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                    </span>
                    <button
                      className="button button-danger button-small"
                      onClick={() => removerProducto(item.id)}
                    >
                      ✕
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="total-section">
            <div className="total-label">Total a cobrar</div>
            <div className="total-amount">${total.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="button button-secondary"
                onClick={cancelarVenta}
                disabled={cargando}
                style={{ flex: 1 }}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                onClick={handleCobrar}
                disabled={cargando}
                style={{ flex: 2 }}
              >
                {cargando ? 'Procesando...' : 'COBRAR'}
              </button>
            </div>
          </div>
        </>
      )}

      {/* Modal para Cantidad del Escáner */}
      {productoEscaneado && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '400px', width: '90%' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '15px' }}>
              <h2 style={{ margin: 0, color: '#4caf50' }}>Scanner</h2>
              <button 
                className="button button-ghost" 
                onClick={() => {
                  setProductoEscaneado(null);
                  setTimeout(() => inputRef.current?.focus(), 50);
                }} 
                style={{ padding: '0 5px', fontSize: '18px' }}
              >
                ✕
              </button>
            </div>
            
            <h3 style={{ marginBottom: '10px' }}>{productoEscaneado.nombre}</h3>
            <div style={{ fontSize: '14px', color: '#666', marginBottom: '20px' }}>
              Stock: {productoEscaneado.stock} | Precio: ${productoEscaneado.precio_unitario.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            
            <div className="input-group">
              <label>🛒 Cantidad a vender:</label>
              <input 
                ref={cantidadRef}
                type="number"
                className="input"
                style={{ fontSize: '24px', textAlign: 'center', height: '60px' }}
                value={cantidadEscaneada}
                min="1"
                onChange={(e) => setCantidadEscaneada(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    confirmarCantidad();
                  } else if (e.key === 'Escape') {
                    setProductoEscaneado(null);
                    setTimeout(() => inputRef.current?.focus(), 50);
                  }
                }}
              />
            </div>

            <div style={{ display: 'flex', gap: '10px', marginTop: '20px' }}>
              <button
                className="button button-secondary"
                onClick={() => {
                  setProductoEscaneado(null);
                  setTimeout(() => inputRef.current?.focus(), 50);
                }}
                style={{ flex: 1 }}
              >
                Cancelar (Esc)
              </button>
              <button
                className="button button-primary"
                onClick={confirmarCantidad}
                style={{ flex: 1, fontWeight: 'bold' }}
              >
                ✅ Agregar (Enter)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal de método de pago */}
      {mostrarModal && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div className="card" style={{ maxWidth: '400px' }}>
            <h2>Seleccionar Método de Pago</h2>
            
            <div className="input-group">
              <label htmlFor="metodo">Método de pago:</label>
              <select
                id="metodo"
                className="input"
                value={metodoPago}
                onChange={(e) => setMetodoPago(e.target.value)}
                style={{ width: '100%', padding: '12px' }}
              >
                <option value="efectivo">Efectivo</option>
                <option value="tarjeta">Tarjeta</option>
                <option value="mixto">Mixto</option>
              </select>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                className="button button-secondary"
                onClick={() => setMostrarModal(false)}
                disabled={cargando}
                style={{ flex: 1 }}
              >
                Cancelar
              </button>
              <button
                className="button button-primary"
                onClick={procesarVenta}
                disabled={cargando}
                style={{ flex: 1 }}
              >
                {cargando ? 'Procesando...' : 'Confirmar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
