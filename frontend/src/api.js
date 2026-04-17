const API_PROTOCOL =
  typeof window !== "undefined" ? window.location.protocol : "http:";
const API_HOST =
  typeof window !== "undefined" ? window.location.hostname : "localhost";
const API_BASE_URL = `${API_PROTOCOL}//${API_HOST}:3001`;

let token = localStorage.getItem("token");

export function setToken(newToken) {
  token = newToken;
  if (newToken) {
    localStorage.setItem("token", newToken);
  } else {
    localStorage.removeItem("token");
  }
}

export function getToken() {
  return token;
}

function getHeaders() {
  return {
    "Content-Type": "application/json",
    ...(token && { Authorization: `Bearer ${token}` }),
  };
}

// Auth
export async function login(usuario, contrasena) {
  const response = await fetch(`${API_BASE_URL}/login`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ usuario, contrasena }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Error en login");
  }

  return response.json();
}

// Productos
export async function obtenerProductos() {
  const response = await fetch(`${API_BASE_URL}/productos`, {
    headers: getHeaders(),
  });

  if (!response.ok) throw new Error("Error obteniendo productos");
  return response.json();
}

export async function buscarProductosCodigo(codigo) {
  const response = await fetch(`${API_BASE_URL}/productos/${codigo}`, {
    headers: getHeaders(),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Producto no encontrado");
  }

  return response.json();
}

export async function buscarProductos(query) {
  const response = await fetch(
    `${API_BASE_URL}/productos/buscar?query=${encodeURIComponent(query)}`,
    {
      headers: getHeaders(),
    },
  );

  if (!response.ok) throw new Error("Error en búsqueda");
  return response.json();
}

// Ventas
export async function registrarVenta(items, metodo_pago, observaciones) {
  const response = await fetch(`${API_BASE_URL}/ventas`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ items, metodo_pago, observaciones }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Error registrando venta");
  }

  return response.json();
}

export async function obtenerVenta(id) {
  const response = await fetch(`${API_BASE_URL}/ventas/${id}`, {
    headers: getHeaders(),
  });

  if (!response.ok) throw new Error("Error obteniendo venta");
  return response.json();
}

// Stock
export async function reponerStock(producto_id, cantidad, observaciones) {
  const response = await fetch(`${API_BASE_URL}/stock/reponer`, {
    method: "POST",
    headers: getHeaders(),
    body: JSON.stringify({ producto_id, cantidad, observaciones }),
  });

  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.error || "Error en reposición");
  }

  return response.json();
}
