import "./index.css";
import {
  login,
  setToken,
  buscarProductosCodigo,
  buscarProductos,
  registrarVenta,
  reponerStock,
} from "./api";

const root = document.getElementById("root");
let flashTimer = null;

function loadStoredUser() {
  try {
    const raw = localStorage.getItem("usuario");
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

const state = {
  usuario: loadStoredUser(),
  vista: "ventas",
  carrito: [],
  productoPendiente: null,
  ticket: null,
  error: "",
  mensaje: "",
  procesando: false,
  stockBusqueda: "",
  stockResultados: [],
  stockSeleccionado: null,
};

const currency = new Intl.NumberFormat("es-AR", {
  style: "currency",
  currency: "ARS",
  minimumFractionDigits: 2,
});

function formatMoney(value) {
  return currency.format(Number(value || 0));
}

function escapeHtml(value = "") {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function cartTotal() {
  return state.carrito.reduce(
    (sum, item) => sum + Number(item.precio_unitario) * Number(item.cantidad),
    0,
  );
}

function focusElement(id, shouldSelect = false) {
  requestAnimationFrame(() => {
    const element = document.getElementById(id);
    if (element) {
      element.focus();
      if (shouldSelect && typeof element.select === "function") {
        element.select();
      }
    }
  });
}

function showFlash({ error = "", mensaje = "" } = {}) {
  state.error = error;
  state.mensaje = mensaje;

  if (flashTimer) {
    clearTimeout(flashTimer);
    flashTimer = null;
  }

  if (mensaje) {
    flashTimer = setTimeout(() => {
      state.mensaje = "";
      render();
    }, 2500);
  }

  render();
}

function logout() {
  localStorage.removeItem("usuario");
  setToken(null);
  state.usuario = null;
  state.vista = "ventas";
  state.carrito = [];
  state.productoPendiente = null;
  state.ticket = null;
  state.stockBusqueda = "";
  state.stockResultados = [];
  state.stockSeleccionado = null;
  showFlash();
}

function changeView(vista) {
  state.vista = vista;
  state.error = "";
  state.mensaje = "";
  render();

  if (vista === "ventas") {
    focusElement("codigo-input");
  } else {
    focusElement("stock-query");
  }
}

async function submitLogin(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const usuario = String(formData.get("usuario") || "").trim();
  const contrasena = String(formData.get("contrasena") || "").trim();

  if (!usuario || !contrasena) {
    showFlash({ error: "Completa usuario y contraseña." });
    return;
  }

  state.procesando = true;
  render();

  try {
    const data = await login(usuario, contrasena);
    setToken(data.token);
    localStorage.setItem("usuario", JSON.stringify(data.usuario));
    state.usuario = data.usuario;
    state.procesando = false;
    state.error = "";
    state.mensaje = "";
    render();
    focusElement("codigo-input");
  } catch (error) {
    state.procesando = false;
    showFlash({ error: error.message || "No se pudo iniciar sesión." });
  }
}

async function submitCodigo(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const codigo = String(formData.get("codigo") || "").trim();

  if (!codigo) {
    showFlash({ error: "Ingresa un código." });
    return;
  }

  state.procesando = true;
  render();

  try {
    const producto = await buscarProductosCodigo(codigo);
    state.productoPendiente = { ...producto, cantidad: 1 };
    state.ticket = null;
    state.procesando = false;
    state.error = "";
    state.mensaje = "";
    render();
    focusElement("cantidad-pendiente", true);
  } catch (error) {
    state.procesando = false;
    showFlash({ error: error.message || "Producto no encontrado." });
    focusElement("codigo-input", true);
  }
}

function agregarProductoPendiente() {
  if (!state.productoPendiente) return;

  const cantidad = Number(
    document.getElementById("cantidad-pendiente")?.value || 0,
  );
  if (!cantidad || cantidad <= 0) {
    showFlash({ error: "Ingresa una cantidad válida." });
    return;
  }

  const existente = state.carrito.find(
    (item) => item.id === state.productoPendiente.id,
  );

  if (existente) {
    state.carrito = state.carrito.map((item) =>
      item.id === state.productoPendiente.id
        ? { ...item, cantidad: Number(item.cantidad) + cantidad }
        : item,
    );
  } else {
    state.carrito = [
      ...state.carrito,
      { ...state.productoPendiente, cantidad },
    ];
  }

  const nombre = state.productoPendiente.nombre;
  state.productoPendiente = null;
  state.ticket = null;
  showFlash({ mensaje: `${nombre} agregado al carrito.` });
  focusElement("codigo-input");
}

function cancelarProductoPendiente() {
  state.productoPendiente = null;
  render();
  focusElement("codigo-input");
}

function changeCartQuantity(id, delta) {
  state.carrito = state.carrito
    .map((item) =>
      item.id === id
        ? { ...item, cantidad: Number(item.cantidad) + delta }
        : item,
    )
    .filter((item) => item.cantidad > 0);

  render();
}

function setCartQuantity(id, cantidad) {
  const qty = Number(cantidad || 0);
  if (!qty || qty <= 0) {
    state.carrito = state.carrito.filter((item) => item.id !== id);
  } else {
    state.carrito = state.carrito.map((item) =>
      item.id === id ? { ...item, cantidad: qty } : item,
    );
  }

  render();
}

function removeCartItem(id) {
  state.carrito = state.carrito.filter((item) => item.id !== id);
  render();
}

async function cobrarVenta() {
  if (!state.carrito.length) {
    showFlash({ error: "Agrega productos antes de cobrar." });
    return;
  }

  const metodoPago =
    document.getElementById("metodo-pago")?.value || "efectivo";
  state.procesando = true;
  render();

  try {
    const items = state.carrito.map((item) => ({
      codigo: item.codigo,
      cantidad: Number(item.cantidad),
      precio_unitario: Number(item.precio_unitario),
    }));

    const resultado = await registrarVenta(items, metodoPago, "");
    state.ticket = resultado;
    state.carrito = [];
    state.productoPendiente = null;
    state.procesando = false;
    showFlash({ mensaje: "Venta registrada correctamente." });
    focusElement("codigo-input");
  } catch (error) {
    state.procesando = false;
    showFlash({ error: error.message || "No se pudo registrar la venta." });
  }
}

function cancelarVenta() {
  state.carrito = [];
  state.productoPendiente = null;
  state.ticket = null;
  showFlash();
  focusElement("codigo-input");
}

async function buscarEnStock(event) {
  event.preventDefault();
  const formData = new FormData(event.currentTarget);
  const query = String(formData.get("query") || "").trim();

  state.stockBusqueda = query;

  if (query.length < 2) {
    showFlash({ error: "Escribe al menos 2 letras o un código." });
    return;
  }

  state.procesando = true;
  render();

  try {
    const resultados = await buscarProductos(query);
    state.stockResultados = resultados;
    state.stockSeleccionado = null;
    state.procesando = false;
    state.error = "";
    render();
  } catch (error) {
    state.procesando = false;
    showFlash({ error: error.message || "No se pudo buscar productos." });
  }
}

function seleccionarProductoStock(id) {
  const producto = state.stockResultados.find((item) => item.id === id);
  if (!producto) return;

  state.stockSeleccionado = producto;
  state.error = "";
  state.mensaje = "";
  render();
  focusElement("stock-cantidad", true);
}

async function reponerProducto(event) {
  event.preventDefault();

  if (!state.stockSeleccionado) {
    showFlash({ error: "Selecciona un producto." });
    return;
  }

  const formData = new FormData(event.currentTarget);
  const cantidad = Number(formData.get("cantidad") || 0);
  const observaciones = String(formData.get("observaciones") || "").trim();

  if (!cantidad || cantidad <= 0) {
    showFlash({ error: "Ingresa una cantidad válida." });
    return;
  }

  state.procesando = true;
  render();

  try {
    const resultado = await reponerStock(
      state.stockSeleccionado.id,
      cantidad,
      observaciones,
    );
    state.procesando = false;
    state.stockSeleccionado = null;
    state.stockBusqueda = "";
    state.stockResultados = [];
    showFlash({ mensaje: resultado.mensaje || "Stock actualizado." });
    focusElement("stock-query");
  } catch (error) {
    state.procesando = false;
    showFlash({ error: error.message || "No se pudo actualizar el stock." });
  }
}

function cancelStockSelection() {
  state.stockSeleccionado = null;
  render();
  focusElement("stock-query");
}

function renderLogin() {
  root.innerHTML = `
    <div class="login-shell">
      <div class="login-card">
        <span class="badge">Kiosco POS</span>
        <h1>Ingreso al sistema</h1>
        <p class="muted">Pantalla simple, rápida y lista para usar.</p>

        ${renderAlerts()}

        <form id="login-form" class="stack-lg">
          <div>
            <label for="usuario">Usuario</label>
            <input id="usuario" name="usuario" type="text" placeholder="Ej: cajero1" autocomplete="username" />
          </div>

          <div>
            <label for="contrasena">Contraseña</label>
            <input id="contrasena" name="contrasena" type="password" placeholder="••••" autocomplete="current-password" />
          </div>

          <button class="btn btn-primary" type="submit" ${state.procesando ? "disabled" : ""}>
            ${state.procesando ? "Ingresando..." : "Entrar"}
          </button>
        </form>

        <div class="demo-users">
          <strong>Usuarios de prueba</strong>
          <p>Cajero: cajero1 / 1234</p>
          <p>Supervisor: supervisor / 4321</p>
          <p>Admin: admin / admin123</p>
        </div>
      </div>
    </div>
  `;
}

function renderAlerts() {
  return `
    ${state.error ? `<div class="alert alert-error">${escapeHtml(state.error)}</div>` : ""}
    ${state.mensaje ? `<div class="alert alert-success">${escapeHtml(state.mensaje)}</div>` : ""}
  `;
}

function renderTicket() {
  if (!state.ticket?.venta) return "";

  return `
    <div class="alert alert-success">
      <strong>Venta guardada</strong><br />
      Ticket #${escapeHtml(state.ticket.venta.id)} · ${formatMoney(state.ticket.venta.total)} · ${escapeHtml(state.ticket.venta.metodo_pago)}
    </div>
  `;
}

function renderVentas() {
  return `
    <div class="page">
      <section class="panel stack-lg">
        <div>
          <h2>Caja</h2>
          <p class="muted">Escanea el código, confirma cantidad y cobra.</p>
        </div>

        ${renderAlerts()}
        ${renderTicket()}

        <form id="codigo-form" class="form-row">
          <div>
            <label for="codigo-input">Código de barras</label>
            <input id="codigo-input" name="codigo" type="text" placeholder="Escanea o escribe el código" ${state.procesando ? "disabled" : ""} />
          </div>
          <button class="btn btn-dark" type="submit" ${state.procesando ? "disabled" : ""}>Agregar</button>
        </form>

        ${
          state.productoPendiente
            ? `
          <div class="pending-box stack-md">
            <div>
              <strong>${escapeHtml(state.productoPendiente.nombre)}</strong>
              <div class="muted">Código: ${escapeHtml(state.productoPendiente.codigo)} · Stock: ${escapeHtml(state.productoPendiente.stock)} · Precio: ${formatMoney(state.productoPendiente.precio_unitario)}</div>
            </div>
            <div class="pending-actions">
              <input id="cantidad-pendiente" class="qty-input" type="number" min="1" step="1" value="1" />
              <button id="btn-confirmar-pendiente" class="btn btn-primary" type="button">Confirmar</button>
              <button id="btn-cancelar-pendiente" class="btn btn-secondary" type="button">Cancelar</button>
            </div>
          </div>
        `
            : ""
        }

        <div class="stack-md">
          <h3>Carrito</h3>
          ${
            state.carrito.length
              ? `
            <div class="cart-list">
              ${state.carrito
                .map(
                  (item) => `
                <div class="cart-item">
                  <div>
                    <strong>${escapeHtml(item.nombre)}</strong>
                    <div class="item-meta">${escapeHtml(item.codigo)} · ${formatMoney(item.precio_unitario)} c/u</div>
                  </div>
                  <div class="qty-controls">
                    <button class="btn btn-secondary js-qty-down" type="button" data-id="${item.id}">−</button>
                    <input class="qty-input js-qty-input" type="number" min="1" value="${item.cantidad}" data-id="${item.id}" />
                    <button class="btn btn-secondary js-qty-up" type="button" data-id="${item.id}">+</button>
                    <span class="line-total">${formatMoney(item.precio_unitario * item.cantidad)}</span>
                    <button class="btn btn-danger js-remove-item" type="button" data-id="${item.id}">Quitar</button>
                  </div>
                </div>
              `,
                )
                .join("")}
            </div>
          `
              : `<div class="empty-state">Todavía no hay productos cargados.</div>`
          }
        </div>
      </section>

      <aside class="summary-box">
        <div class="muted muted-light">Resumen</div>
        <div class="summary-total">${formatMoney(cartTotal())}</div>

        <div class="stack-md">
          <div>
            <label for="metodo-pago">Método de pago</label>
            <select id="metodo-pago">
              <option value="efectivo">Efectivo</option>
              <option value="tarjeta">Tarjeta</option>
              <option value="mixto">Mixto</option>
            </select>
          </div>

          <button id="btn-cobrar" class="btn btn-primary" type="button" ${state.procesando ? "disabled" : ""}>
            ${state.procesando ? "Procesando..." : "Cobrar"}
          </button>
          <button id="btn-cancelar-venta" class="btn btn-secondary" type="button">Vaciar carrito</button>
        </div>
      </aside>
    </div>
  `;
}

function renderStock() {
  return `
    <div class="page single-column">
      <section class="panel stack-lg">
        <div>
          <h2>Reposición de stock</h2>
          <p class="muted">Busca el producto y suma unidades al inventario.</p>
        </div>

        ${renderAlerts()}

        <form id="stock-search-form" class="form-row">
          <div>
            <label for="stock-query">Producto o código</label>
            <input id="stock-query" name="query" type="text" value="${escapeHtml(state.stockBusqueda)}" placeholder="Ej: coca o 7790150041652" ${state.procesando ? "disabled" : ""} />
          </div>
          <button class="btn btn-dark" type="submit" ${state.procesando ? "disabled" : ""}>Buscar</button>
        </form>

        ${
          state.stockResultados.length
            ? `
          <div class="result-list">
            ${state.stockResultados
              .map(
                (producto) => `
              <button class="result-item js-select-stock" type="button" data-id="${producto.id}">
                <span>
                  <strong>${escapeHtml(producto.nombre)}</strong>
                  <span class="muted">${escapeHtml(producto.codigo)} · Stock: ${escapeHtml(producto.stock)}</span>
                </span>
                <span>${formatMoney(producto.precio_unitario)}</span>
              </button>
            `,
              )
              .join("")}
          </div>
        `
            : ""
        }

        ${
          state.stockSeleccionado
            ? `
          <div class="selected-box">
            <strong>${escapeHtml(state.stockSeleccionado.nombre)}</strong>
            <div class="muted">Código: ${escapeHtml(state.stockSeleccionado.codigo)} · Stock actual: ${escapeHtml(state.stockSeleccionado.stock)}</div>
          </div>

          <form id="restock-form" class="stack-md">
            <div>
              <label for="stock-cantidad">Cantidad a agregar</label>
              <input id="stock-cantidad" name="cantidad" type="number" min="1" step="1" placeholder="0" ${state.procesando ? "disabled" : ""} />
            </div>
            <div>
              <label for="stock-observaciones">Observaciones</label>
              <textarea id="stock-observaciones" name="observaciones" rows="3" placeholder="Ej: compra a distribuidor"></textarea>
            </div>
            <div class="pending-actions">
              <button class="btn btn-primary" type="submit" ${state.procesando ? "disabled" : ""}>Actualizar stock</button>
              <button id="btn-cancelar-stock" class="btn btn-secondary" type="button">Cancelar</button>
            </div>
          </form>
        `
            : ""
        }
      </section>
    </div>
  `;
}

function renderApp() {
  const puedeReponer = ["admin", "supervisor"].includes(state.usuario?.rol);

  root.innerHTML = `
    <div class="app-shell">
      <header class="topbar">
        <div class="brand">
          <span class="badge">Kiosco POS</span>
          <h1>Sistema de caja</h1>
          <p>Interfaz vanilla, simple y rápida.</p>
        </div>

        <div class="topbar-actions">
          <span class="pill">${escapeHtml(state.usuario.usuario)} · ${escapeHtml(state.usuario.rol)}</span>
          <button id="btn-logout" class="btn btn-secondary" type="button">Salir</button>
        </div>
      </header>

      <nav class="tabs">
        <button id="tab-ventas" class="tab ${state.vista === "ventas" ? "active" : ""}" type="button">Caja</button>
        ${puedeReponer ? `<button id="tab-stock" class="tab ${state.vista === "stock" ? "active" : ""}" type="button">Stock</button>` : ""}
      </nav>

      ${state.vista === "stock" && puedeReponer ? renderStock() : renderVentas()}
    </div>
  `;
}

function bindEvents() {
  document
    .getElementById("login-form")
    ?.addEventListener("submit", submitLogin);
  document.getElementById("btn-logout")?.addEventListener("click", logout);
  document
    .getElementById("tab-ventas")
    ?.addEventListener("click", () => changeView("ventas"));
  document
    .getElementById("tab-stock")
    ?.addEventListener("click", () => changeView("stock"));
  document
    .getElementById("codigo-form")
    ?.addEventListener("submit", submitCodigo);
  document
    .getElementById("btn-confirmar-pendiente")
    ?.addEventListener("click", agregarProductoPendiente);
  document
    .getElementById("btn-cancelar-pendiente")
    ?.addEventListener("click", cancelarProductoPendiente);
  document.getElementById("btn-cobrar")?.addEventListener("click", cobrarVenta);
  document
    .getElementById("btn-cancelar-venta")
    ?.addEventListener("click", cancelarVenta);
  document
    .getElementById("stock-search-form")
    ?.addEventListener("submit", buscarEnStock);
  document
    .getElementById("restock-form")
    ?.addEventListener("submit", reponerProducto);
  document
    .getElementById("btn-cancelar-stock")
    ?.addEventListener("click", cancelStockSelection);

  document.querySelectorAll(".js-qty-down").forEach((button) => {
    button.addEventListener("click", () =>
      changeCartQuantity(Number(button.dataset.id), -1),
    );
  });

  document.querySelectorAll(".js-qty-up").forEach((button) => {
    button.addEventListener("click", () =>
      changeCartQuantity(Number(button.dataset.id), 1),
    );
  });

  document.querySelectorAll(".js-remove-item").forEach((button) => {
    button.addEventListener("click", () =>
      removeCartItem(Number(button.dataset.id)),
    );
  });

  document.querySelectorAll(".js-qty-input").forEach((input) => {
    input.addEventListener("change", () =>
      setCartQuantity(Number(input.dataset.id), input.value),
    );
  });

  document.querySelectorAll(".js-select-stock").forEach((button) => {
    button.addEventListener("click", () =>
      seleccionarProductoStock(Number(button.dataset.id)),
    );
  });
}

function render() {
  if (!state.usuario) {
    renderLogin();
  } else {
    renderApp();
  }

  bindEvents();
}

render();
