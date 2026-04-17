import { useState } from 'react';
import { login, setToken } from '../api';

export default function LoginView({ onLoginSuccess }) {
  const [usuario, setUsuario] = useState('');
  const [contrasena, setContrasena] = useState('');
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setCargando(true);

    try {
      const data = await login(usuario, contrasena);
      setToken(data.token);
      onLoginSuccess(data.usuario);
    } catch (err) {
      setError(err.message || 'Error en login');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className="login-container">
      <div className="login-card">
        <h1>🏪 Kiosco POS</h1>
        
        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label htmlFor="usuario">Usuario</label>
            <input
              id="usuario"
              type="text"
              className="input"
              value={usuario}
              onChange={(e) => setUsuario(e.target.value)}
              placeholder="Ingrese su usuario"
              disabled={cargando}
              autoFocus
            />
          </div>

          <div className="input-group">
            <label htmlFor="contrasena">Contraseña</label>
            <input
              id="contrasena"
              type="password"
              className="input"
              value={contrasena}
              onChange={(e) => setContrasena(e.target.value)}
              placeholder="Ingrese su contraseña"
              disabled={cargando}
            />
          </div>

          <button
            type="submit"
            className="button button-primary"
            disabled={cargando}
            style={{ width: '100%', marginTop: '20px' }}
          >
            {cargando ? 'Ingresando...' : 'Ingresar'}
          </button>
        </form>

        <div style={{ marginTop: '30px', textAlign: 'center', fontSize: '12px', color: '#999' }}>
          <p><strong>Usuarios de prueba:</strong></p>
          <p>Cajero: cajero1 / 1234</p>
          <p>Supervisor: supervisor / 4321</p>
          <p>Admin: admin / admin123</p>
        </div>
      </div>
    </div>
  );
}
