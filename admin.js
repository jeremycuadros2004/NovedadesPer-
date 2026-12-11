// ============================================================================
// PANEL ADMINISTRATIVO PROTEGIDO (MULTI-ADMIN): NOVEDADES PERÚ
// ============================================================================

const SESSION_KEY = "novedades_admin_session_v2";
const LOCKOUT_KEY = "novedades_admin_lockout_v2";
const INACTIVIDAD_MAX_MS = 20 * 60 * 1000;

let adminActualEmail = "";
let adminActualNombre = "";
let listaProductosAdmin = [];
let timerInactividad = null;

const loginGate = document.getElementById("admin-login-gate");
const panelMain = document.getElementById("admin-panel-main");
const gateError = document.getElementById("gate-error");
const toastContainer = document.getElementById("toast-container");

function mostrarToast(msg) {
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  toastContainer.appendChild(el);
  setTimeout(() => el.remove(), 2800);
}

function obtenerLockout() {
  try {
    const d = JSON.parse(localStorage.getItem(LOCKOUT_KEY) || "null");
    if (!d) return { intentos: 0, bloqueadoHasta: 0 };
    if (d.bloqueadoHasta && Date.now() > d.bloqueadoHasta) {
      localStorage.removeItem(LOCKOUT_KEY);
      return { intentos: 0, bloqueadoHasta: 0 };
    }
    return d;
  } catch (e) {
    return { intentos: 0, bloqueadoHasta: 0 };
  }
}

function verificarSesion() {
  try {
    const s = JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null");
    if (s && s.autenticado && Date.now() < s.expiraEn) {
      const adminObj = NovedadesAPI.buscarAdminPorEmail(s.email);
      if (adminObj) {
        adminActualEmail = adminObj.email;
        adminActualNombre = adminObj.nombre;
        activarPanelAdmin();
        return true;
      }
    }
  } catch (e) {}
  return false;
}

function reiniciarInactividad() {
  clearTimeout(timerInactividad);
  timerInactividad = setTimeout(() => {
    sessionStorage.removeItem(SESSION_KEY);
    alert("Sesión cerrada por inactividad por seguridad.");
    location.reload();
  }, INACTIVIDAD_MAX_MS);
}

function activarPanelAdmin() {
  loginGate.classList.add("oculto");
  panelMain.classList.remove("oculto");
  document.getElementById("admin-sesion-badge").textContent = `${adminActualNombre} (${adminActualEmail}) · ADMIN`;
  reiniciarInactividad();
  ["click", "keydown"].forEach((ev) => document.addEventListener(ev, reiniciarInactividad));
  cargarDatosPanel();
}

document.getElementById("form-admin-gate").addEventListener("submit", (e) => {
  e.preventDefault();
  gateError.classList.add("oculto");

  const lock = obtenerLockout();
  if (lock.bloqueadoHasta > Date.now()) {
    const segs = Math.ceil((lock.bloqueadoHasta - Date.now()) / 1000);
    gateError.textContent = `Acceso bloqueado temporalmente por intentos fallidos. Espera ${segs}s.`;
    gateError.classList.remove("oculto");
    return;
  }

  const email = document.getElementById("gate-email").value.trim();
  const pass = document.getElementById("gate-pass").value;
  const adminObj = NovedadesAPI.buscarAdminPorEmail(email);

  if (!adminObj || pass !== adminObj.clave) {
    const intentos = (lock.intentos || 0) + 1;
    if (intentos >= 3) {
      localStorage.setItem(LOCKOUT_KEY, JSON.stringify({
        intentos,
        bloqueadoHasta: Date.now() + 3 * 60 * 1000
      }));
      gateError.textContent = "3 intentos fallidos. Panel bloqueado durante 3 minutos.";
    } else {
      localStorage.setItem(LOCKOUT_KEY, JSON.stringify({ intentos, bloqueadoHasta: 0 }));
      gateError.textContent = `Correo no autorizado o clave incorrecta (${intentos}/3).`;
    }
    gateError.classList.remove("oculto");
    return;
  }

  localStorage.removeItem(LOCKOUT_KEY);
  adminActualEmail = adminObj.email;
  adminActualNombre = adminObj.nombre;
  sessionStorage.setItem(SESSION_KEY, JSON.stringify({
    autenticado: true,
    email: adminActualEmail,
    nombre: adminActualNombre,
    expiraEn: Date.now() + 30 * 60 * 1000
  }));
  NovedadesAPI.registrarAuditoria(adminActualEmail, "LOGIN_PANEL", "admin.html", `Ingreso de ${adminActualNombre}`);
  activarPanelAdmin();
});

document.getElementById("btn-admin-salir").addEventListener("click", () => {
  sessionStorage.removeItem(SESSION_KEY);
  location.href = "index.html";
});

// Pestañas
document.querySelectorAll("[data-tab]").forEach((btn) => {
  btn.addEventListener("click", () => {
    document.querySelectorAll("[data-tab]").forEach((b) => b.classList.remove("activo"));
    btn.classList.add("activo");
    document.querySelectorAll(".tab-panel").forEach((p) => p.classList.add("oculto"));
    document.getElementById(btn.dataset.tab).classList.remove("oculto");
  });
});

function renderTablaPedidosFiltrada() {
  const todos = NovedadesAPI.obtenerPedidos();
  const q = (document.getElementById("filtro-buscar-pedido")?.value || "").trim().toLowerCase();
  const filtroDoc = document.getElementById("filtro-doc-pedido")?.value || "TODOS";
  const filtroEst = document.getElementById("filtro-estado-pedido")?.value || "TODOS";

  const filtrados = todos.filter((ped) => {
    const matchDoc = filtroDoc === "TODOS" || ped.docTipo === filtroDoc;
    const matchEst = filtroEst === "TODOS" || ped.estado === filtroEst;
    const matchQ = !q ||
      (ped.codigo && ped.codigo.toLowerCase().includes(q)) ||
      (ped.clienteNombre && ped.clienteNombre.toLowerCase().includes(q)) ||
      (ped.docNumero && ped.docNumero.toLowerCase().includes(q));
    return matchDoc && matchEst && matchQ;
  });

  const estados = ["ORDEN_GENERADA", "EN_PREPARACION", "EN_AGENCIA_REPARTO", "ENTREGADO", "CANCELADO"];
  document.getElementById("tabla-admin-pedidos").innerHTML = filtrados.length
    ? filtrados.map((ped) => `
      <tr>
        <td><strong style="color:var(--cyan-light);">#${ped.codigo}</strong><br><small>${ped.fecha}</small></td>
        <td><strong>${ped.clienteNombre}</strong><br><small>${ped.docTipo}: ${ped.docNumero} · Cel: ${ped.celular}</small></td>
        <td><span class="badge-verificado">${ped.comprobanteTipo || (ped.docTipo === "RUC" ? "FACTURA" : "BOLETA")}</span></td>
        <td>${ped.zona}${ped.agencia ? ` (${ped.agencia})` : ""}<br><small>${ped.direccion}${ped.referencia ? ` | Ref: ${ped.referencia}` : ""}</small></td>
        <td><small>${ped.items.join("<br>")}</small></td>
        <td><strong>S/ ${Number(ped.total).toFixed(2)}</strong><br><small>${ped.pago}</small></td>
        <td>
          <select data-estado-pedido="${ped.codigo}" style="background:var(--bg);color:var(--text);border:1px solid var(--border);padding:0.3rem;border-radius:6px;">
            ${estados.map((st) => `<option value="${st}" ${ped.estado === st ? "selected" : ""}>${st}</option>`).join("")}
          </select>
        </td>
      </tr>
    `).join("")
    : `<tr><td colspan="7" style="color:var(--muted);">No hay pedidos que coincidan con el filtro.</td></tr>`;
}

document.getElementById("filtro-buscar-pedido")?.addEventListener("input", renderTablaPedidosFiltrada);
document.getElementById("filtro-doc-pedido")?.addEventListener("change", renderTablaPedidosFiltrada);
document.getElementById("filtro-estado-pedido")?.addEventListener("change", renderTablaPedidosFiltrada);

async function cargarDatosPanel() {
  listaProductosAdmin = await NovedadesAPI.obtenerProductos(true);
  const pedidos = NovedadesAPI.obtenerPedidos();
  const auditoria = NovedadesAPI.obtenerAuditoria();
  const admins = NovedadesAPI.obtenerAdmins();

  // KPIs
  document.getElementById("kpi-productos").textContent = listaProductosAdmin.filter((p) => p.activo !== false).length;
  document.getElementById("kpi-bajo-stock").textContent = listaProductosAdmin.filter((p) => p.stock <= 4).length;
  document.getElementById("kpi-pedidos").textContent = pedidos.length;
  const sumaVentas = pedidos.filter((p) => p.estado !== "CANCELADO").reduce((s, p) => s + Number(p.total || 0), 0);
  document.getElementById("kpi-ventas").textContent = `S/ ${sumaVentas.toFixed(2)}`;

  // Tabla productos con ajuste rápido de stock (-1, +1 e input directo)
  document.getElementById("tabla-admin-productos").innerHTML = listaProductosAdmin.map((p) => `
    <tr>
      <td><strong>${p.nombre}</strong><br><small style="color:var(--muted);">${p.activo !== false ? "Publicado" : "Borrador"}</small></td>
      <td>${p.categoria}</td>
      <td>S/ ${Number(p.precio).toFixed(2)}</td>
      <td><strong style="color:${p.stock <= 4 ? "#fbbf24" : "#4ade80"};">${p.stock} unid.</strong></td>
      <td>
        <div class="stock-controls">
          <button type="button" class="btn-mini" data-stock-delta="${p.id}" data-delta="-1">-1</button>
          <input type="number" min="0" value="${p.stock}" class="input-stock-inline" data-stock-input="${p.id}" />
          <button type="button" class="btn-mini" data-stock-save="${p.id}">OK</button>
          <button type="button" class="btn-mini" data-stock-delta="${p.id}" data-delta="1">+1</button>
        </div>
      </td>
      <td style="white-space:nowrap;">
        <button type="button" class="btn-mini" data-edit-prod="${p.id}">Editar</button>
        <button type="button" class="btn-mini btn-mini-danger" data-del-prod="${p.id}">Eliminar</button>
      </td>
    </tr>
  `).join("");

  // Tabla pedidos
  renderTablaPedidosFiltrada();

  // Tabla auditoría
  document.getElementById("tabla-admin-auditoria").innerHTML = auditoria.length
    ? auditoria.map((log) => `
      <tr>
        <td>${log.fecha}</td>
        <td>${log.adminEmail}</td>
        <td><strong>${log.accion}</strong></td>
        <td>${log.entidad}</td>
        <td>${log.detalle}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="5" style="color:var(--muted);">Sin movimientos registrados aún.</td></tr>`;

  // Tabla administradores autorizados
  document.getElementById("tabla-admins-lista").innerHTML = admins.map((adm) => `
    <tr>
      <td><strong>${adm.nombre}</strong></td>
      <td>${adm.email}</td>
      <td><span class="badge-verificado">${adm.rol}</span></td>
      <td>
        ${admins.length > 1 && adm.email.toLowerCase() !== adminActualEmail.toLowerCase()
          ? `<button type="button" class="btn-mini btn-mini-danger" data-del-admin="${adm.email}">Quitar</button>`
          : `<small style="color:var(--muted);">Activo</small>`}
      </td>
    </tr>
  `).join("");
}

// Guardar o editar producto
document.getElementById("form-admin-producto").addEventListener("submit", async (e) => {
  e.preventDefault();
  const idStr = document.getElementById("prod-id").value;
  const nombre = document.getElementById("prod-nombre").value.trim();
  const categoria = document.getElementById("prod-categoria").value;
  const etiqueta = document.getElementById("prod-etiqueta").value.trim() || null;
  const precioAntesVal = document.getElementById("prod-precio-antes").value;
  const precioAntes = precioAntesVal ? Number(precioAntesVal) : null;
  const precio = Number(document.getElementById("prod-precio").value);
  const stock = Number(document.getElementById("prod-stock").value);
  const activo = document.getElementById("prod-activo").value === "true";
  const medidas = document.getElementById("prod-medidas").value.trim();
  const variantes = document.getElementById("prod-variantes").value
    .split(",").map((v) => v.trim()).filter(Boolean);
  const descripcion = document.getElementById("prod-descripcion").value.trim();
  const caracteristicas = document.getElementById("prod-caracteristicas").value
    .split("\n").map((c) => c.trim()).filter(Boolean);
  const imagenes = document.getElementById("prod-imagenes").value
    .split("\n").map((u) => u.trim()).filter(Boolean);

  if (idStr) {
    const id = Number(idStr);
    listaProductosAdmin = listaProductosAdmin.map((p) =>
      p.id === id ? { ...p, nombre, categoria, etiqueta, precioAntes, precio, stock, activo, medidas, variantes, descripcion, caracteristicas, imagenes } : p
    );
    NovedadesAPI.registrarAuditoria(adminActualEmail, "EDITAR_PRODUCTO", nombre, `Precio: S/ ${precio.toFixed(2)} | Stock: ${stock}`);
  } else {
    const nuevoId = listaProductosAdmin.reduce((m, p) => Math.max(m, p.id), 0) + 1;
    listaProductosAdmin.push({
      id: nuevoId,
      nombre,
      categoria,
      etiqueta,
      rating: 5.0,
      resenas: 1,
      precioAntes,
      precio,
      stock,
      activo,
      medidas,
      variantes: variantes.length ? variantes : ["Estándar"],
      descripcion,
      caracteristicas,
      imagenes
    });
    NovedadesAPI.registrarAuditoria(adminActualEmail, "CREAR_PRODUCTO", nombre, `Precio: S/ ${precio.toFixed(2)} | Stock: ${stock}`);
  }

  await NovedadesAPI.guardarProductos(listaProductosAdmin, adminActualEmail);
  limpiarFormProducto();
  cargarDatosPanel();
  mostrarToast("Catálogo actualizado correctamente");
});

function limpiarFormProducto() {
  document.getElementById("form-admin-producto").reset();
  document.getElementById("prod-id").value = "";
  document.getElementById("form-prod-titulo").textContent = "Nuevo Producto Hogar";
}
document.getElementById("btn-limpiar-form-prod").addEventListener("click", limpiarFormProducto);

document.body.addEventListener("click", async (e) => {
  // Editar producto
  const editId = e.target.dataset.editProd;
  if (editId) {
    const p = listaProductosAdmin.find((x) => x.id === Number(editId));
    if (!p) return;
    document.getElementById("form-prod-titulo").textContent = `Editando: ${p.nombre}`;
    document.getElementById("prod-id").value = p.id;
    document.getElementById("prod-nombre").value = p.nombre;
    document.getElementById("prod-categoria").value = p.categoria;
    document.getElementById("prod-etiqueta").value = p.etiqueta || "";
    document.getElementById("prod-precio-antes").value = p.precioAntes || "";
    document.getElementById("prod-precio").value = p.precio;
    document.getElementById("prod-stock").value = p.stock;
    document.getElementById("prod-activo").value = String(p.activo !== false);
    document.getElementById("prod-medidas").value = p.medidas || "";
    document.getElementById("prod-variantes").value = (p.variantes || []).join(", ");
    document.getElementById("prod-descripcion").value = p.descripcion;
    document.getElementById("prod-caracteristicas").value = (p.caracteristicas || []).join("\n");
    document.getElementById("prod-imagenes").value = (p.imagenes || []).join("\n");
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  // Ajuste rápido -1 / +1
  const deltaId = e.target.dataset.stockDelta;
  if (deltaId) {
    const id = Number(deltaId);
    const delta = Number(e.target.dataset.delta);
    listaProductosAdmin = listaProductosAdmin.map((p) => {
      if (p.id === id) {
        const nuevoStock = Math.max(0, p.stock + delta);
        NovedadesAPI.registrarAuditoria(adminActualEmail, "AJUSTE_STOCK", p.nombre, `Stock ${p.stock} -> ${nuevoStock}`);
        return { ...p, stock: nuevoStock };
      }
      return p;
    });
    await NovedadesAPI.guardarProductos(listaProductosAdmin, adminActualEmail);
    cargarDatosPanel();
    mostrarToast("Stock actualizado");
  }

  // Guardar stock escrito directamente en input
  const saveStockId = e.target.dataset.stockSave;
  if (saveStockId) {
    const id = Number(saveStockId);
    const inp = document.querySelector(`[data-stock-input="${id}"]`);
    if (!inp) return;
    const nuevoVal = Math.max(0, parseInt(inp.value, 10) || 0);
    listaProductosAdmin = listaProductosAdmin.map((p) => {
      if (p.id === id) {
        NovedadesAPI.registrarAuditoria(adminActualEmail, "AJUSTE_STOCK", p.nombre, `Stock fijado: ${p.stock} -> ${nuevoVal}`);
        return { ...p, stock: nuevoVal };
      }
      return p;
    });
    await NovedadesAPI.guardarProductos(listaProductosAdmin, adminActualEmail);
    cargarDatosPanel();
    mostrarToast(`Stock actualizado a ${nuevoVal}`);
  }

  // Eliminar producto
  const delId = e.target.dataset.delProd;
  if (delId) {
    const id = Number(delId);
    const prod = listaProductosAdmin.find((p) => p.id === id);
    if (!prod || !confirm(`¿Eliminar "${prod.nombre}" del catálogo?`)) return;
    listaProductosAdmin = listaProductosAdmin.filter((p) => p.id !== id);
    NovedadesAPI.registrarAuditoria(adminActualEmail, "ELIMINAR_PRODUCTO", prod.nombre, "Producto eliminado");
    await NovedadesAPI.guardarProductos(listaProductosAdmin, adminActualEmail);
    cargarDatosPanel();
    mostrarToast("Producto eliminado");
  }

  // Quitar administrador
  const delAdminEmail = e.target.dataset.delAdmin;
  if (delAdminEmail) {
    if (!confirm(`¿Quitar acceso administrativo a ${delAdminEmail}?`)) return;
    const filtrados = NovedadesAPI.obtenerAdmins().filter((a) => a.email.toLowerCase() !== delAdminEmail.toLowerCase());
    NovedadesAPI.guardarAdmins(filtrados);
    NovedadesAPI.registrarAuditoria(adminActualEmail, "ADMIN_QUITADO", delAdminEmail, "Acceso revocado");
    cargarDatosPanel();
    mostrarToast("Administrador eliminado");
  }
});

document.body.addEventListener("change", (e) => {
  const cod = e.target.dataset.estadoPedido;
  if (cod) {
    NovedadesAPI.actualizarEstadoPedido(cod, e.target.value, adminActualEmail);
    cargarDatosPanel();
    mostrarToast(`Estado de #${cod} actualizado`);
  }
});

// Agregar o actualizar administrador
document.getElementById("form-admin-seguridad").addEventListener("submit", (e) => {
  e.preventDefault();
  const nombre = document.getElementById("cfg-admin-nombre").value.trim();
  const email = document.getElementById("cfg-admin-email").value.trim();
  const clave = document.getElementById("cfg-admin-clave").value;

  const admins = NovedadesAPI.obtenerAdmins();
  const idx = admins.findIndex((a) => a.email.toLowerCase() === email.toLowerCase());
  if (idx >= 0) {
    admins[idx] = { ...admins[idx], nombre, clave, rol: "ADMIN" };
  } else {
    admins.push({ nombre, email, clave, rol: "ADMIN" });
  }
  NovedadesAPI.guardarAdmins(admins);
  NovedadesAPI.registrarAuditoria(adminActualEmail, "SEGURIDAD_ADMIN", email, `Administrador guardado (${nombre})`);
  e.target.reset();
  cargarDatosPanel();
  mostrarToast(`Administrador ${nombre} guardado`);
});

// Exportar CSV
document.getElementById("btn-exportar-pedidos-csv").addEventListener("click", () => {
  const pedidos = NovedadesAPI.obtenerPedidos();
  if (!pedidos.length) return mostrarToast("No hay pedidos para exportar");

  const encabezados = ["Codigo", "Fecha", "Cliente", "Documento", "Comprobante", "Celular", "Zona", "Agencia", "Direccion", "Referencia", "Pago", "Productos", "Total_PEN", "Estado"];
  const filas = pedidos.map((p) => [
    p.codigo,
    `"${p.fecha}"`,
    `"${p.clienteNombre}"`,
    `"${p.docTipo} ${p.docNumero}"`,
    `"${p.comprobanteTipo || ""}"`,
    p.celular,
    `"${p.zona}"`,
    `"${p.agencia || ""}"`,
    `"${p.direccion}"`,
    `"${p.referencia || ""}"`,
    `"${p.pago}"`,
    `"${p.items.join(" | ")}"`,
    Number(p.total).toFixed(2),
    p.estado
  ].join(","));

  const csvContent = "\uFEFF" + [encabezados.join(","), ...filas].join("\n");
  const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `resumen_pedidos_novedades_${new Date().toISOString().slice(0, 10)}.csv`;
  a.click();
  NovedadesAPI.registrarAuditoria(adminActualEmail, "EXPORTAR_CSV", "Pedidos", `${pedidos.length} pedidos exportados`);
  mostrarToast("Resumen CSV descargado");
});

// Respaldo JSON
document.getElementById("btn-respaldo-json").addEventListener("click", () => {
  const backup = {
    fechaRespaldo: new Date().toISOString(),
    admins: NovedadesAPI.obtenerAdmins(),
    productos: listaProductosAdmin,
    pedidos: NovedadesAPI.obtenerPedidos(),
    resenas: NovedadesAPI.obtenerResenas(),
    auditoria: NovedadesAPI.obtenerAuditoria()
  };
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `respaldo_novedades_${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  NovedadesAPI.registrarAuditoria(adminActualEmail, "RESPALDO_JSON", "Base Completa", "Copia de seguridad descargada");
  mostrarToast("Respaldo JSON descargado");
});

verificarSesion();
