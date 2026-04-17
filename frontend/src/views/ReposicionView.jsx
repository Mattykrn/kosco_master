import { useState, useEffect, useRef } from 'react';
import { buscarProductos, buscarProductosCodigo, reponerStock } from '../api';

export default function ReposicionView({ usuario }) {
  const [busqueda, setBusqueda] = useState('');
  const [resultados, setResultados] = useState([]);
  const [productoSeleccionado, setProductoSeleccionado] = useState(null);
  const [cantidad, setCantidad] = useState('');
  const [observaciones, setObservaciones] = useState('');
  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [exito, setExito] = useState('');
  const inputRef = useRef(null);
  const cantidadRef = useRef(null);

  useEffect(() => {
    if (busqueda.length > 2) {
      buscarProductosDelimitado();
    } else {
      setResultados([]);
    }
  }, [busqueda]);

  const buscarProductosDelimitado = async () => {
    try {
      const resultados = await buscarProductos(busqueda);
      setResultados(resultados);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleKeyPress = async (e) => {
    if (e.key === 'Enter' && busqueda.trim().length > 0) {
      e.preventDefault();
      try {
        setCargando(true);
        const producto = await buscarProductosCodigo(busqueda.trim());
        if (producto) {
          seleccionarProducto(producto);
        }
      } catch (err) {
        // Fallback or ignore
        buscarProductosDelimitado();
      } finally {
        setCargando(false);
      }
    }
  };

  const seleccionarProducto = (producto) => {
    setProductoSeleccionado(producto);
    setBusqueda('');
    setResultados([]);
    setCantidad('');
    setObservaciones('');
    setError('');
    setTimeout(() => {
      if (cantidadRef.current) cantidadRef.current.focus();
    }, 50);
  };

  const handleReponer = async (e) => {
    e.preventDefault();
    
    if (!productoSeleccionado || !cantidad || parseInt(cantidad) <= 0) {
      setError('Seleccione producto y cantidad válida');
      return;
    }

    setCargando(true);
    setError('');
    setExito('');

    try {
      const resultado = await reponerStock(
        productoSeleccionado.id,
        parseInt(cantidad),
        observaciones
      );

      setExito(resultado.mensaje);
      setProductoSeleccionado(null);
      setCantidad('');
      setObservaciones('');

      setTimeout(() => setExito(''), 3000);
      setTimeout(() => {
        if (inputRef.current) inputRef.current.focus();
      }, 50);
    } catch (err) {
      setError(err.message);
    } finally {
      setCargando(false);
    }
  };

  const cancelarReposicion = () => {
    setProductoSeleccionado(null);
    setBusqueda('');
    setResultados([]);
    setCantidad('');
    setObservaciones('');
    setError('');
    setExito('');
    setTimeout(() => {
      if (inputRef.current) inputRef.current.focus();
    }, 50);
  };

  return (
    <div className="view-container">
      {error && <div className="alert alert-error">{error}</div>}
      {exito && <div className="alert alert-success">{exito}</div>}

      {!productoSeleccionado ? (
        <div className="card">
          <h2>Buscar Producto</h2>
          <div className="input-group">
            <label htmlFor="busqueda">Nombre o código del producto:</label>
            <input
              id="busqueda"
              ref={inputRef}
              type="text"
              className="input"
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder="Ingrese nombre o código..."
              autoFocus
            />
          </div>

          {resultados.length > 0 && (
            <div className="search-results">
              <ul className="product-list">
                {resultados.map(producto => (
                  <li
                    key={producto.id}
                    className="product-item"
                    onClick={() => seleccionarProducto(producto)}
                  >
                    <div className="product-info">
                      <div className="product-name">{producto.nombre}</div>
                      <div className="product-code">Código: {producto.codigo}</div>
                      <div className="product-code">Stock actual: <strong>{producto.stock}</strong></div>
                    </div>
                    <div className="product-price">${producto.precio_unitario.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</div>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {busqueda.length > 2 && resultados.length === 0 && (
            <div style={{ padding: '20px', textAlign: 'center', color: '#999' }}>
              No se encontraron productos
            </div>
          )}
        </div>
      ) : (
        <div className="card">
          <h2>Reposición de Stock</h2>

          {/* Producto seleccionado */}
          <div style={{
            background: '#f5f5f5',
            padding: '15px',
            borderRadius: '6px',
            marginBottom: '20px'
          }}>
            <h3>{productoSeleccionado.nombre}</h3>
            <p><strong>Código:</strong> {productoSeleccionado.codigo}</p>
            <p><strong>Precio:</strong> ${productoSeleccionado.precio_unitario.toLocaleString('es-AR', { minimumFractionDigits: 2 })}</p>
            <p><strong>Stock Actual:</strong> {productoSeleccionado.stock}</p>
          </div>

          <form onSubmit={handleReponer}>
            <div className="input-group">
              <label htmlFor="cantidad">Cantidad a agregar:</label>
              <input
                id="cantidad"
                ref={cantidadRef}
                type="number"
                min="1"
                step="0.01"
                className="input"
                value={cantidad}
                onChange={(e) => setCantidad(e.target.value)}
                placeholder="0"
                disabled={cargando}
                autoFocus
              />
            </div>

            <div className="input-group">
              <label htmlFor="observaciones">Observaciones (opcional):</label>
              <textarea
                id="observaciones"
                className="input"
                value={observaciones}
                onChange={(e) => setObservaciones(e.target.value)}
                placeholder="Ej: Compra a distribuidor..."
                rows="3"
                disabled={cargando}
                style={{ fontFamily: 'inherit', resize: 'vertical' }}
              />
            </div>

            {cantidad && (
              <div style={{
                background: '#e3f2fd',
                padding: '15px',
                borderRadius: '6px',
                marginBottom: '20px',
                textAlign: 'center'
              }}>
                <p><strong>Stock nuevo será:</strong> {productoSeleccionado.stock} + {cantidad} = <strong style={{ color: '#667eea', fontSize: '18px' }}>{parseFloat(productoSeleccionado.stock || 0) + parseFloat(cantidad || 0)}</strong></p>
              </div>
            )}

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                type="button"
                className="button button-secondary"
                onClick={cancelarReposicion}
                disabled={cargando}
                style={{ flex: 1 }}
              >
                Cancelar
              </button>
              <button
                type="submit"
                className="button button-primary"
                disabled={cargando || !cantidad}
                style={{ flex: 2 }}
              >
                {cargando ? 'Actualizando...' : 'ACTUALIZAR STOCK'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
