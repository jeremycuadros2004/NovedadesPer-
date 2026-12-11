// ============================================================================
// CONTROLADOR COMPARTIDO: NOVEDADES HOGAR (INICIO CORPORATIVO + TIENDA + CHATBOT)
// ============================================================================
import {
  inicializarDatosBase,
  obtenerProductos,
  obtenerSesionActual,
  iniciarSesion,
  registrarCliente,
  cerrarSesionUsuario,
  registrarPedidoConStock,
  obtenerPedidosPorCliente,
  validarCupon,
  obtenerResenasPublicas,
  publicarResena,
  consultarDocumentoPeru
} from "./api.js";

const NUMERO_WHATSAPP = "51997530049";
const META_ENVIO_GRATIS = 150;

const estado = {
  productos: [],
  carrito: JSON.parse(localStorage.getItem("novedades_carrito_v2") || "[]"),
  favoritos: JSON.parse(localStorage.getItem("novedades_favs_v2") || "[]"),
  vistos: JSON.parse(localStorage.getItem("novedades_vistos_v2") || "[]"),
  comboSeleccionados: [],
  categoriaActiva: "Todos",
  busqueda: "",
  orden: "destacados",
  cuponActivo: null,
  sesion: null,
  productoDetalleActual: null,
  varianteSeleccionada: null,
  cantidadDetalle: 1,
  ultimoPedidoConfirmado: null
};

const $ = (id) => document.getElementById(id);
const formatoSol = (n) => `S/ ${Number(n || 0).toFixed(2)}`;

function mostrarToast(mensaje) {
  const cont = $("toast-container");
  if (!cont) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = mensaje;
  cont.appendChild(el);
  setTimeout(() => el.remove(), 3400);
}

function guardarCarritoLocal() {
  localStorage.setItem("novedades_carrito_v2", JSON.stringify(estado.carrito));
  actualizarIndicadoresCarrito();
}

document.addEventListener("DOMContentLoaded", async () => {
  await inicializarDatosBase();
  estado.sesion = obtenerSesionActual();
  estado.productos = await obtenerProductos();

  actualizarHeaderSesion();
  actualizarIndicadoresCarrito();

  if ($("grid-productos")) {
    renderizarCatalogo();
    renderizarComboSelector();
    renderizarVistosRecientes();
  }
  if ($("grid-resenas")) {
    await renderizarResenas();
  }

  conectarEventos();
  conectarChatbot();
});

// -------------------- CHATBOT DE ATENCIÓN --------------------
function conectarChatbot() {
  const btnToggle = $("btn-toggle-chatbot");
  const ventana = $("chatbot-ventana");
  const btnCerrar = $("btn-cerrar-chatbot");
  const form = $("form-chatbot");
  const input = $("input-chatbot");
  const mensajes = $("chatbot-mensajes");

  if (!btnToggle || !ventana) return;

  btnToggle.onclick = () => ventana.classList.toggle("oculto");
  if (btnCerrar) btnCerrar.onclick = () => ventana.classList.add("oculto");

  const agregarBurbuja = (html, tipo = "bot") => {
    const div = document.createElement("div");
    div.className = tipo === "user" ? "user-msg" : "bot-msg";
    div.innerHTML = html;
    mensajes.appendChild(div);
    mensajes.scrollTop = mensajes.scrollHeight;
  };

  const responderConsulta = (textoRaw) => {
    const q = textoRaw.toLowerCase();
    if (q.includes("catalogo") || q.includes("producto") || q.includes("ver")) {
      agregarBurbuja(`Contamos con artículos de Cocina, Organización, Iluminación, Decoración, Smart Home y Limpieza. <a href="tienda.html" style="color:var(--cyan); font-weight:700;">Abre la tienda aquí</a>.`);
    } else if (q.includes("envio") || q.includes("delivery") || q.includes("provincia")) {
      agregarBurbuja(`El envío en <strong>Lima Metropolitana</strong> cuesta S/ 12.00 y a <strong>Provincias</strong> S/ 22.00. Si tu compra supera los <strong>S/ 150.00, el envío es gratis</strong>.`);
    } else if (q.includes("factura") || q.includes("boleta") || q.includes("ruc") || q.includes("dni")) {
      agregarBurbuja(`Emitimos <strong>Boleta y Factura Electrónica</strong>. En el carrito selecciona Factura e ingresa tu RUC de 11 dígitos para completar tus datos.`);
    } else if (q.includes("cupon") || q.includes("descuento") || q.includes("combo")) {
      agregarBurbuja(`Aplica el cupón <strong style="color:var(--cyan);">HOGAR10</strong> (10% desde S/ 60) o arma un <strong>Combo Hogar de 3+ productos</strong> en la tienda para obtener 10% de descuento.`);
    } else if (q.includes("asesor") || q.includes("whatsapp") || q.includes("humano")) {
      const saludo = encodeURIComponent("Hola Novedades, vengo de la tienda web y quisiera consultar sobre un producto para el hogar.");
      agregarBurbuja(`Te atendemos por WhatsApp al <strong>997 530 049</strong>. <a href="https://wa.me/${NUMERO_WHATSAPP}?text=${saludo}" target="_blank" style="color:#4ade80; font-weight:700;">Abrir chat de WhatsApp</a>.`);
    } else {
      agregarBurbuja(`Puedes ver nuestro catálogo en <a href="tienda.html" style="color:var(--cyan); font-weight:700;">la tienda</a> o escribirnos directo al <a href="https://wa.me/${NUMERO_WHATSAPP}" target="_blank" style="color:#4ade80; font-weight:700;">WhatsApp 997 530 049</a>.`);
    }
  };

  document.querySelectorAll("[data-bot-q]").forEach(btn => {
    btn.onclick = () => {
      agregarBurbuja(btn.textContent, "user");
      setTimeout(() => responderConsulta(btn.dataset.botQ), 250);
    };
  });

  if (form) {
    form.onsubmit = (e) => {
      e.preventDefault();
      const val = input.value.trim();
      if (!val) return;
      agregarBurbuja(val, "user");
      input.value = "";
      setTimeout(() => responderConsulta(val), 280);
    };
  }
}

// -------------------- CATÁLOGO Y FILTROS --------------------
function renderizarCatalogo() {
  const grid = $("grid-productos");
  if (!grid) return;

  let lista = [...estado.productos];

  if (estado.categoriaActiva !== "Todos") {
    lista = lista.filter(p => p.categoria === estado.categoriaActiva);
  }
  if (estado.busqueda.trim()) {
    const q = estado.busqueda.toLowerCase();
    lista = lista.filter(p =>
      p.titulo.toLowerCase().includes(q) ||
      p.categoria.toLowerCase().includes(q) ||
      (p.descripcion || "").toLowerCase().includes(q)
    );
  }

  if (estado.orden === "menor-precio") lista.sort((a, b) => a.precio - b.precio);
  else if (estado.orden === "mayor-precio") lista.sort((a, b) => b.precio - a.precio);
  else if (estado.orden === "mejor-valorados") lista.sort((a, b) => (b.rating || 5) - (a.rating || 5));

  if ($("resumen-catalogo")) {
    $("resumen-catalogo").textContent = `Mostrando ${lista.length} artículo(s) para tu hogar`;
  }
  grid.innerHTML = "";

  if (!lista.length) {
    grid.innerHTML = `<p style="color:var(--muted); grid-column:1/-1;">No encontramos artículos con ese filtro. Prueba otra categoría o palabra clave.</p>`;
    return;
  }

  lista.forEach(prod => {
    const esFav = estado.favoritos.includes(prod.id);
    const agotado = Number(prod.stock || 0) <= 0;
    const stockClase = agotado ? "stock-agotado" : prod.stock <= 5 ? "stock-bajo" : "stock-ok";
    const stockTexto = agotado ? "Agotado" : prod.stock <= 5 ? `¡Quedan ${prod.stock}!` : `Stock: ${prod.stock}`;

    const card = document.createElement("article");
    card.className = "card-producto";
    card.innerHTML = `
      <div class="card-img-wrap" data-ver="${prod.id}">
        <img src="${prod.imagen}" alt="${prod.titulo}" loading="lazy" />
        ${prod.precioAntes > prod.precio ? `<span class="card-badge">OFERTA</span>` : ""}
        <button type="button" class="btn-fav ${esFav ? "activo" : ""}" data-fav="${prod.id}" title="Guardar en favoritos">♥</button>
        <span class="stock-pill ${stockClase}">${stockTexto}</span>
      </div>
      <div class="card-body">
        <div class="card-meta">
          <span class="card-cat">${prod.categoria}</span>
          <span class="card-rating">★ ${Number(prod.rating || 4.9).toFixed(1)}</span>
        </div>
        <h3 class="card-titulo" data-ver="${prod.id}">${prod.titulo}</h3>
        ${prod.medidas ? `<div class="card-medida-mini">${prod.medidas}</div>` : ""}
        <p class="card-desc">${prod.descripcion}</p>
        <div class="card-footer">
          <div>
            ${prod.precioAntes > prod.precio ? `<small class="precio-tachado" style="display:block;">${formatoSol(prod.precioAntes)}</small>` : ""}
            <span class="card-precio">${formatoSol(prod.precio)}</span>
          </div>
          <div class="card-acciones">
            <button type="button" class="btn-ver" data-ver="${prod.id}">Ver</button>
            <button type="button" class="btn-agregar" data-add="${prod.id}" ${agotado ? "disabled" : ""}>
              ${agotado ? "Sin stock" : "+ Carrito"}
            </button>
          </div>
        </div>
      </div>
    `;
    grid.appendChild(card);
  });

  grid.querySelectorAll("[data-ver]").forEach(el => {
    el.addEventListener("click", () => abrirModalDetalle(el.dataset.ver));
  });
  grid.querySelectorAll("[data-add]").forEach(btn => {
    btn.addEventListener("click", () => {
      const p = estado.productos.find(x => x.id === btn.dataset.add);
      if (p) agregarAlCarrito(p, 1, p.variantes?.[0] || null);
    });
  });
  grid.querySelectorAll("[data-fav]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleFavorito(btn.dataset.fav);
    });
  });
}

// -------------------- DETALLE DE PRODUCTO --------------------
function abrirModalDetalle(id) {
  const prod = estado.productos.find(p => p.id === id);
  if (!prod || !$("modal-detalle")) return;

  estado.productoDetalleActual = prod;
  estado.cantidadDetalle = 1;
  estado.varianteSeleccionada = prod.variantes?.[0] || null;

  estado.vistos = [prod.id, ...estado.vistos.filter(x => x !== prod.id)].slice(0, 4);
  localStorage.setItem("novedades_vistos_v2", JSON.stringify(estado.vistos));
  renderizarVistosRecientes();

  $("detalle-img-principal").src = prod.imagen;
  $("detalle-cat").textContent = prod.categoria;
  $("detalle-titulo").textContent = prod.titulo;
  $("detalle-rating").textContent = `★★★★★ ${Number(prod.rating || 4.9).toFixed(1)} (${prod.totalResenas || 10} opiniones)`;
  $("detalle-precio").textContent = formatoSol(prod.precio);
  $("detalle-desc").textContent = prod.descripcion;
  $("detalle-cantidad").textContent = "1";

  const thumbsEl = $("detalle-miniaturas");
  const galeria = prod.imagenes && prod.imagenes.length ? prod.imagenes : [prod.imagen];
  thumbsEl.innerHTML = galeria.map((imgUrl, idx) => `
    <button type="button" class="thumb-btn ${idx === 0 ? "activo" : ""}" data-thumb="${imgUrl}">
      <img src="${imgUrl}" alt="Vista ${idx + 1}" />
    </button>
  `).join("");
  thumbsEl.querySelectorAll("[data-thumb]").forEach(btn => {
    btn.onclick = () => {
      $("detalle-img-principal").src = btn.dataset.thumb;
      thumbsEl.querySelectorAll(".thumb-btn").forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
    };
  });

  const agotado = Number(prod.stock || 0) <= 0;
  const stockEl = $("detalle-stock");
  stockEl.textContent = agotado ? "Agotado" : `${prod.stock} disponibles`;
  stockEl.className = `stock-pill-inline ${agotado ? "stock-agotado" : "stock-ok"}`;

  if (prod.precioAntes > prod.precio) {
    $("detalle-precio-antes").textContent = formatoSol(prod.precioAntes);
    $("detalle-precio-antes").classList.remove("oculto");
  } else {
    $("detalle-precio-antes").classList.add("oculto");
  }

  const medidasBox = $("detalle-medidas-box");
  if (prod.medidas) {
    medidasBox.textContent = `Dimensiones / Capacidad: ${prod.medidas}`;
    medidasBox.classList.remove("oculto");
  } else {
    medidasBox.classList.add("oculto");
  }

  const varBox = $("detalle-variantes-box");
  const varLista = $("detalle-variantes-lista");
  varLista.innerHTML = "";
  if (prod.variantes && prod.variantes.length) {
    varBox.classList.remove("oculto");
    prod.variantes.forEach((v, idx) => {
      const chip = document.createElement("button");
      chip.type = "button";
      chip.className = `var-chip ${idx === 0 ? "activo" : ""}`;
      chip.textContent = v;
      chip.onclick = () => {
        estado.varianteSeleccionada = v;
        varLista.querySelectorAll(".var-chip").forEach(c => c.classList.remove("activo"));
        chip.classList.add("activo");
      };
      varLista.appendChild(chip);
    });
  } else {
    varBox.classList.add("oculto");
  }

  $("detalle-specs-lista").innerHTML = (prod.specs || ["Garantía Novedades Perú"]).map(s => `<li>• ${s}</li>`).join("");
  $("detalle-agregar-btn").disabled = agotado;
  $("overlay").classList.remove("oculto");
  $("modal-detalle").classList.remove("oculto");
}

// -------------------- ARMA TU COMBO HOGAR --------------------
function renderizarComboSelector() {
  const grid = $("combo-selector-grid");
  if (!grid) return;
  grid.innerHTML = "";

  estado.productos.filter(p => p.stock > 0).forEach(prod => {
    const activo = estado.comboSeleccionados.includes(prod.id);
    const item = document.createElement("div");
    item.className = `combo-item-check ${activo ? "seleccionado" : ""}`;
    item.innerHTML = `
      <img src="${prod.imagen}" alt="${prod.titulo}" />
      <div style="flex:1; min-width:0;">
        <div style="font-size:0.82rem; font-weight:700; white-space:nowrap; overflow:hidden; text-overflow:ellipsis;">${prod.titulo}</div>
        <div style="font-size:0.78rem; color:var(--cyan); font-weight:700;">${formatoSol(prod.precio)}</div>
      </div>
      <strong style="color:var(--cyan);">${activo ? "✓" : "+"}</strong>
    `;
    item.onclick = () => {
      if (estado.comboSeleccionados.includes(prod.id)) {
        estado.comboSeleccionados = estado.comboSeleccionados.filter(x => x !== prod.id);
      } else {
        estado.comboSeleccionados.push(prod.id);
      }
      renderizarComboSelector();
      actualizarResumenCombo();
    };
    grid.appendChild(item);
  });
  actualizarResumenCombo();
}

function actualizarResumenCombo() {
  if (!$("combo-lista-seleccionados")) return;
  const seleccionados = estado.productos.filter(p => estado.comboSeleccionados.includes(p.id));
  $("combo-lista-seleccionados").innerHTML = seleccionados.length
    ? seleccionados.map(p => `<div style="display:flex; justify-content:space-between; font-size:0.82rem;"><span>• ${p.titulo}</span><strong>${formatoSol(p.precio)}</strong></div>`).join("")
    : `<small style="color:var(--muted);">Aún no has seleccionado productos.</small>`;

  const suma = seleccionados.reduce((acc, p) => acc + p.precio, 0);
  const aplicaDescuento = seleccionados.length >= 3;
  const desc = aplicaDescuento ? suma * 0.10 : 0;
  const total = suma - desc;

  $("combo-estado-texto").textContent = aplicaDescuento
    ? `Listo: ${seleccionados.length} artículos con 10% de descuento.`
    : `Selecciona ${Math.max(0, 3 - seleccionados.length)} artículo(s) más para el 10% de descuento.`;
  $("combo-suma-normal").textContent = formatoSol(suma);
  $("combo-descuento").textContent = `- ${formatoSol(desc)}`;
  $("combo-total-final").textContent = formatoSol(total);
  $("btn-agregar-combo-carrito").disabled = !aplicaDescuento;
}

// -------------------- CARRITO Y CHECKOUT --------------------
function agregarAlCarrito(prod, cantidad = 1, variante = null, descuentoEspecial = 0) {
  const claveItem = `${prod.id}::${variante || "estandar"}`;
  const existente = estado.carrito.find(i => i.claveItem === claveItem);

  if (existente) {
    if (existente.cantidad + cantidad > prod.stock) {
      mostrarToast(`Stock máximo disponible: ${prod.stock} unidades.`);
      return;
    }
    existente.cantidad += cantidad;
  } else {
    estado.carrito.push({
      claveItem,
      id: prod.id,
      titulo: prod.titulo,
      variante,
      precio: prod.precio,
      cantidad,
      stockMax: prod.stock,
      descuentoEspecial
    });
  }
  guardarCarritoLocal();
  mostrarToast(`Agregado: ${prod.titulo}`);
}

function actualizarIndicadoresCarrito() {
  const totalUnids = estado.carrito.reduce((acc, i) => acc + i.cantidad, 0);
  if ($("contador-carrito")) $("contador-carrito").textContent = totalUnids;
  if ($("contador-favoritos")) $("contador-favoritos").textContent = estado.favoritos.length;

  if (!$("drawer-carrito")) return;

  const subtotal = estado.carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const descCombo = estado.carrito.reduce((acc, i) => acc + (i.descuentoEspecial || 0) * i.cantidad, 0);
  const descCupon = estado.cuponActivo ? (subtotal - descCombo) * (estado.cuponActivo.porcentaje / 100) : 0;
  const descuentoTotal = descCombo + descCupon;
  const neto = Math.max(0, subtotal - descuentoTotal);

  const tipoEntrega = $("checkout-tipo-entrega")?.value || "DELIVERY_LIMA";
  let envio = 0;
  if (neto > 0 && neto < META_ENVIO_GRATIS) {
    if (tipoEntrega === "DELIVERY_LIMA") envio = 12;
    else if (tipoEntrega === "ENVIO_PROVINCIA") envio = 22;
  }

  const totalFinal = neto + envio;

  const faltaEnvio = Math.max(0, META_ENVIO_GRATIS - neto);
  const pct = Math.min(100, (neto / META_ENVIO_GRATIS) * 100);
  $("progreso-barra-envio").style.width = `${pct}%`;
  $("texto-barra-envio").textContent = faltaEnvio === 0
    ? "¡Envío gratis activado en tu pedido!"
    : `Te faltan ${formatoSol(faltaEnvio)} para obtener Envío Gratis`;

  const bannerRec = $("banner-recordatorio-carrito");
  if (bannerRec) {
    if (totalUnids > 0 && $("drawer-carrito").classList.contains("oculto")) {
      $("rec-cant").textContent = totalUnids;
      $("rec-total").textContent = formatoSol(totalFinal);
      bannerRec.classList.remove("oculto");
    } else {
      bannerRec.classList.add("oculto");
    }
  }

  const listaEl = $("lista-carrito");
  if (!estado.carrito.length) {
    listaEl.innerHTML = `<p style="color:var(--muted); font-size:0.86rem; text-align:center; padding:1rem 0;">Tu carrito está vacío.</p>`;
  } else {
    listaEl.innerHTML = estado.carrito.map(item => `
      <div class="item-carrito">
        <div>
          <h4>${item.titulo}</h4>
          <p>${item.variante ? `Opción: ${item.variante} • ` : ""}${formatoSol(item.precio)} c/u</p>
        </div>
        <div style="display:flex; align-items:center; gap:0.35rem;">
          <button type="button" class="btn-cant" data-menos-item="${item.claveItem}">-</button>
          <strong>${item.cantidad}</strong>
          <button type="button" class="btn-cant" data-mas-item="${item.claveItem}">+</button>
          <button type="button" class="btn-quitar-item" data-quitar-item="${item.claveItem}" title="Eliminar">✕</button>
        </div>
      </div>
    `).join("");

    listaEl.querySelectorAll("[data-menos-item]").forEach(b => {
      b.onclick = () => modificarCantidadCarrito(b.dataset.menosItem, -1);
    });
    listaEl.querySelectorAll("[data-mas-item]").forEach(b => {
      b.onclick = () => modificarCantidadCarrito(b.dataset.masItem, 1);
    });
    listaEl.querySelectorAll("[data-quitar-item]").forEach(b => {
      b.onclick = () => {
        estado.carrito = estado.carrito.filter(i => i.claveItem !== b.dataset.quitarItem);
        guardarCarritoLocal();
      };
    });
  }

  const ahorroBanner = $("banner-ahorro-total");
  if (descuentoTotal > 0) {
    ahorroBanner.textContent = `Ahorras ${formatoSol(descuentoTotal)} en este pedido`;
    ahorroBanner.classList.remove("oculto");
  } else {
    ahorroBanner.classList.add("oculto");
  }

  $("subtotal-carrito").textContent = formatoSol(subtotal);
  $("descuento-carrito").textContent = `- ${formatoSol(descuentoTotal)}`;
  $("envio-carrito").textContent = envio === 0 ? "GRATIS" : formatoSol(envio);
  $("total-carrito").textContent = formatoSol(totalFinal);

  const clienteBox = $("estado-cliente-carrito");
  if (estado.sesion) {
    clienteBox.innerHTML = `Comprando como <strong>${estado.sesion.nombre}</strong> (${estado.sesion.direccion || "Lima"})`;
    $("campos-invitado").classList.add("oculto");
  } else {
    clienteBox.innerHTML = `Comprando como <strong>Invitado</strong> • Completa tus datos abajo`;
    $("campos-invitado").classList.remove("oculto");
  }
}

function modificarCantidadCarrito(claveItem, delta) {
  const idx = estado.carrito.findIndex(i => i.claveItem === claveItem);
  if (idx < 0) return;
  const item = estado.carrito[idx];
  const nueva = item.cantidad + delta;
  if (nueva <= 0) estado.carrito.splice(idx, 1);
  else if (nueva <= item.stockMax) item.cantidad = nueva;
  else mostrarToast("No hay más unidades disponibles en stock.");
  guardarCarritoLocal();
}

async function finalizarPedido() {
  if (!estado.carrito.length) {
    mostrarToast("Agrega al menos un producto antes de confirmar.");
    return;
  }
  if (!$("check-terminos").checked) {
    mostrarToast("Debes aceptar los términos de venta.");
    return;
  }

  const tipoComprobante = $("checkout-tipo-comprobante").value;
  let facturacion = null;
  if (tipoComprobante === "FACTURA") {
    const ruc = $("checkout-ruc").value.trim();
    const razon = $("checkout-razon-social").value.trim();
    const dirFiscal = $("checkout-direccion-fiscal").value.trim();
    if (ruc.length !== 11 || !razon || !dirFiscal) {
      mostrarToast("Completa los datos válidos de RUC (11 dígitos) y Razón Social.");
      return;
    }
    facturacion = { ruc, razonSocial: razon, direccionFiscal: dirFiscal };
  }

  let cliente;
  if (estado.sesion) {
    cliente = {
      nombre: estado.sesion.nombre,
      telefono: estado.sesion.telefono,
      direccion: estado.sesion.direccion,
      correo: estado.sesion.correo,
      documento: `${estado.sesion.tipoDoc || "DNI"} ${estado.sesion.numDoc || ""}`
    };
  } else {
    const nombre = $("invitado-nombre").value.trim();
    const telefono = $("invitado-telefono").value.trim();
    const direccion = $("invitado-direccion").value.trim();
    if (!nombre || !telefono || !direccion) {
      mostrarToast("Completa tu nombre, teléfono y dirección de entrega.");
      return;
    }
    cliente = { nombre, telefono, direccion, correo: "invitado@novedades.pe", documento: "Invitado" };
  }

  const subtotal = estado.carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
  const descCombo = estado.carrito.reduce((acc, i) => acc + (i.descuentoEspecial || 0) * i.cantidad, 0);
  const descCupon = estado.cuponActivo ? (subtotal - descCombo) * (estado.cuponActivo.porcentaje / 100) : 0;
  const descuento = descCombo + descCupon;
  const neto = Math.max(0, subtotal - descuento);
  const tipoEntrega = $("checkout-tipo-entrega").value;
  const envio = neto >= META_ENVIO_GRATIS || tipoEntrega === "RECOJO_TIENDA" ? 0 : (tipoEntrega === "DELIVERY_LIMA" ? 12 : 22);
  const total = neto + envio;

  try {
    const pedido = await registrarPedidoConStock({
      cliente,
      tipoComprobante,
      facturacion,
      tipoEntrega,
      metodoPago: $("checkout-metodo-pago").value,
      items: estado.carrito,
      subtotal,
      descuento,
      envio,
      total
    });

    estado.ultimoPedidoConfirmado = pedido;
    estado.carrito = [];
    estado.cuponActivo = null;
    guardarCarritoLocal();

    estado.productos = await obtenerProductos();
    renderizarCatalogo();
    cerrarTodoModal();
    mostrarComprobantePedido(pedido);
  } catch (err) {
    mostrarToast(err.message || "Error al registrar el pedido.");
  }
}

function mostrarComprobantePedido(pedido) {
  const lineasItems = pedido.items.map(i => `• ${i.cantidad}x ${i.titulo} (${formatoSol(i.precio * i.cantidad)})`).join("<br>");
  $("comprobante-contenido").innerHTML = `
    <div><strong>Código de Pedido:</strong> ${pedido.codigo}</div>
    <div><strong>Cliente:</strong> ${pedido.cliente.nombre} (${pedido.cliente.telefono})</div>
    <div><strong>Entrega:</strong> ${pedido.cliente.direccion}</div>
    <div><strong>Comprobante:</strong> ${pedido.tipoComprobante} ${pedido.facturacion ? `- RUC ${pedido.facturacion.ruc} (${pedido.facturacion.razonSocial})` : ""}</div>
    <div><strong>Pago:</strong> ${pedido.metodoPago}</div>
    <hr style="border-color:var(--border); margin:0.35rem 0;" />
    <div>${lineasItems}</div>
    <hr style="border-color:var(--border); margin:0.35rem 0;" />
    <div style="font-size:1rem; color:var(--cyan);"><strong>Total a pagar: ${formatoSol(pedido.total)}</strong></div>
  `;
  $("overlay").classList.remove("oculto");
  $("modal-comprobante").classList.remove("oculto");
}

// -------------------- SESIÓN, FAVORITOS, VISTOS Y RESEÑAS --------------------
function actualizarHeaderSesion() {
  const btnAuth = $("btn-abrir-auth");
  const boxUser = $("usuario-logueado-box");
  const linkAdmin = $("link-panel-admin");

  if (!btnAuth || !boxUser) return;

  if (estado.sesion) {
    btnAuth.classList.add("oculto");
    boxUser.classList.remove("oculto");
    if ($("nombre-usuario-header")) $("nombre-usuario-header").textContent = estado.sesion.nombre.split(" ")[0];
    if (linkAdmin) {
      if (estado.sesion.rol === "admin") linkAdmin.classList.remove("oculto");
      else linkAdmin.classList.add("oculto");
    }
  } else {
    btnAuth.classList.remove("oculto");
    boxUser.classList.add("oculto");
    if (linkAdmin) linkAdmin.classList.add("oculto");
  }
}

function toggleFavorito(id) {
  if (estado.favoritos.includes(id)) {
    estado.favoritos = estado.favoritos.filter(x => x !== id);
  } else {
    estado.favoritos.push(id);
    mostrarToast("Guardado en tus favoritos");
  }
  localStorage.setItem("novedades_favs_v2", JSON.stringify(estado.favoritos));
  renderizarCatalogo();
  actualizarIndicadoresCarrito();
}

function renderizarVistosRecientes() {
  const box = $("seccion-vistos-recientes");
  const grid = $("grid-vistos-recientes");
  if (!box || !grid) return;

  const lista = estado.vistos.map(id => estado.productos.find(p => p.id === id)).filter(Boolean);
  if (!lista.length) {
    box.classList.add("oculto");
    return;
  }
  box.classList.remove("oculto");
  grid.innerHTML = lista.map(p => `
    <div class="visto-mini-card" data-ver-visto="${p.id}">
      <img src="${p.imagen}" alt="${p.titulo}" />
      <div>
        <div style="font-size:0.8rem; font-weight:700;">${p.titulo}</div>
        <div style="font-size:0.78rem; color:var(--cyan);">${formatoSol(p.precio)}</div>
      </div>
    </div>
  `).join("");
  grid.querySelectorAll("[data-ver-visto]").forEach(el => {
    el.onclick = () => abrirModalDetalle(el.dataset.verVisto);
  });
}

async function renderizarResenas() {
  const grid = $("grid-resenas");
  if (!grid) return;
  const resenas = await obtenerResenasPublicas();
  grid.innerHTML = resenas.map(r => `
    <article class="resena-card">
      <div class="resena-head">
        <div>
          <strong>${r.autor}</strong>
          <div style="font-size:0.76rem; color:var(--cyan);">${r.productoTitulo}</div>
        </div>
        <span class="badge-verificado">Compra verificada</span>
      </div>
      <div style="color:#fbbf24; font-size:0.85rem;">${"★".repeat(Number(r.calificacion || 5))}</div>
      <p style="font-size:0.85rem; color:var(--muted);">${r.comentario}</p>
      ${r.fotoBase64 ? `<img src="${r.fotoBase64}" class="resena-foto" alt="Foto cliente" />` : ""}
    </article>
  `).join("");
}

function cerrarTodoModal() {
  if ($("overlay")) $("overlay").classList.add("oculto");
  ["modal-detalle", "modal-resena", "modal-comprobante", "modal-auth", "modal-cuenta", "drawer-carrito"].forEach(id => {
    $(id)?.classList.add("oculto");
  });
}

function conectarEventos() {
  if ($("overlay")) $("overlay").onclick = cerrarTodoModal;
  ["btn-cerrar-detalle", "btn-cerrar-resena", "btn-cerrar-comprobante", "btn-cerrar-auth", "btn-cerrar-cuenta", "btn-cerrar-carrito"].forEach(id => {
    if ($(id)) $(id).onclick = cerrarTodoModal;
  });

  if ($("btn-abrir-carrito")) {
    $("btn-abrir-carrito").onclick = () => {
      cerrarTodoModal();
      $("overlay").classList.remove("oculto");
      $("drawer-carrito").classList.remove("oculto");
      actualizarIndicadoresCarrito();
    };
  }
  if ($("btn-abrir-carrito-rec")) $("btn-abrir-carrito-rec").onclick = () => $("btn-abrir-carrito")?.click();
  if ($("btn-cerrar-rec")) $("btn-cerrar-rec").onclick = () => $("banner-recordatorio-carrito")?.classList.add("oculto");

  if ($("input-buscador")) $("input-buscador").oninput = (e) => { estado.busqueda = e.target.value; renderizarCatalogo(); };
  if ($("select-orden")) $("select-orden").onchange = (e) => { estado.orden = e.target.value; renderizarCatalogo(); };

  document.querySelectorAll("#filtros-categorias .filtro-btn").forEach(btn => {
    btn.onclick = () => {
      document.querySelectorAll("#filtros-categorias .filtro-btn").forEach(b => b.classList.remove("activo"));
      btn.classList.add("activo");
      estado.categoriaActiva = btn.dataset.categoria;
      renderizarCatalogo();
    };
  });

  if ($("detalle-menos")) {
    $("detalle-menos").onclick = () => {
      estado.cantidadDetalle = Math.max(1, estado.cantidadDetalle - 1);
      $("detalle-cantidad").textContent = estado.cantidadDetalle;
    };
  }
  if ($("detalle-mas")) {
    $("detalle-mas").onclick = () => {
      const max = estado.productoDetalleActual?.stock || 1;
      estado.cantidadDetalle = Math.min(max, estado.cantidadDetalle + 1);
      $("detalle-cantidad").textContent = estado.cantidadDetalle;
    };
  }
  if ($("detalle-agregar-btn")) {
    $("detalle-agregar-btn").onclick = () => {
      if (estado.productoDetalleActual) {
        agregarAlCarrito(estado.productoDetalleActual, estado.cantidadDetalle, estado.varianteSeleccionada);
        cerrarTodoModal();
      }
    };
  }

  if ($("btn-agregar-combo-carrito")) {
    $("btn-agregar-combo-carrito").onclick = () => {
      const seleccionados = estado.productos.filter(p => estado.comboSeleccionados.includes(p.id));
      if (seleccionados.length < 3) return;
      seleccionados.forEach(p => agregarAlCarrito(p, 1, p.variantes?.[0] || null, p.precio * 0.10));
      estado.comboSeleccionados = [];
      renderizarComboSelector();
      mostrarToast("Combo Hogar con 10% de descuento agregado al carrito.");
    };
  }

  if ($("btn-limpiar-vistos")) {
    $("btn-limpiar-vistos").onclick = () => {
      estado.vistos = [];
      localStorage.removeItem("novedades_vistos_v2");
      renderizarVistosRecientes();
    };
  }

  if ($("btn-aplicar-cupon")) {
    $("btn-aplicar-cupon").onclick = async () => {
      const subtotal = estado.carrito.reduce((acc, i) => acc + i.precio * i.cantidad, 0);
      const msg = $("mensaje-cupon");
      try {
        const cup = await validarCupon($("input-cupon").value, subtotal);
        estado.cuponActivo = cup;
        msg.textContent = `Cupón ${cup.codigo} aplicado (-${cup.porcentaje}%)`;
        msg.style.color = "#4ade80";
        msg.classList.remove("oculto");
        actualizarIndicadoresCarrito();
      } catch (err) {
        estado.cuponActivo = null;
        msg.textContent = err.message;
        msg.style.color = "#ff80bf";
        msg.classList.remove("oculto");
        actualizarIndicadoresCarrito();
      }
    };
  }

  if ($("checkout-tipo-comprobante")) {
    $("checkout-tipo-comprobante").onchange = (e) => {
      $("box-factura-ruc").classList.toggle("oculto", e.target.value !== "FACTURA");
    };
  }
  if ($("checkout-tipo-entrega")) $("checkout-tipo-entrega").onchange = actualizarIndicadoresCarrito;

  if ($("checkout-ruc")) {
    $("checkout-ruc").oninput = async (e) => {
      const val = e.target.value.replace(/\D/g, "");
      e.target.value = val;
      const est = $("estado-consulta-ruc");
      if (val.length === 11) {
        est.textContent = "Consultando RUC en SUNAT...";
        est.className = "doc-estado cargando";
        const data = await consultarDocumentoPeru("RUC", val);
        if (data) {
          $("checkout-razon-social").value = data.razonSocial;
          $("checkout-direccion-fiscal").value = data.direccion;
          est.textContent = "RUC validado correctamente.";
          est.className = "doc-estado ok";
        } else {
          est.textContent = "Completa la Razón Social manualmente.";
          est.className = "doc-estado aviso";
        }
      } else {
        est.textContent = "";
      }
    };
  }

  if ($("btn-finalizar-whatsapp")) $("btn-finalizar-whatsapp").onclick = finalizarPedido;

  if ($("btn-copiar-comprobante")) {
    $("btn-copiar-comprobante").onclick = () => {
      if (estado.ultimoPedidoConfirmado) {
        navigator.clipboard?.writeText(estado.ultimoPedidoConfirmado.codigo);
        mostrarToast("Código copiado al portapapeles.");
      }
    };
  }

  if ($("btn-abrir-whatsapp-comprobante")) {
    $("btn-abrir-whatsapp-comprobante").onclick = () => {
      const p = estado.ultimoPedidoConfirmado;
      if (!p) return;

      const detalle = p.items
        .map(i => `• ${i.cantidad}x ${i.titulo}${i.variante ? ` (${i.variante})` : ""} — ${formatoSol(i.precio * i.cantidad)}`)
        .join("\n");

      const datosFactura = p.facturacion
        ? `\n*RUC:* ${p.facturacion.ruc} (${p.facturacion.razonSocial})`
        : "";

      const mensaje = [
        `Hola *Novedades*, acabo de registrar mi pedido en la web:`,
        ``,
        `*Código:* ${p.codigo}`,
        `*Cliente:* ${p.cliente.nombre}`,
        `*Celular:* ${p.cliente.telefono}`,
        `*Entrega:* ${p.cliente.direccion}`,
        `*Comprobante:* ${p.tipoComprobante}${datosFactura}`,
        `*Pago:* ${p.metodoPago}`,
        ``,
        `*Productos:*`,
        detalle,
        ``,
        `*Total a pagar:* ${formatoSol(p.total)}`,
        ``,
        `Quedo atento para coordinar la entrega. ¡Gracias!`
      ].join("\n");

      window.open(`https://wa.me/${NUMERO_WHATSAPP}?text=${encodeURIComponent(mensaje)}`, "_blank");
    };
  }

  if ($("btn-abrir-auth")) {
    $("btn-abrir-auth").onclick = () => {
      cerrarTodoModal();
      $("overlay").classList.remove("oculto");
      $("modal-auth").classList.remove("oculto");
    };
  }
  if ($("btn-ir-registro")) {
    $("btn-ir-registro").onclick = () => {
      $("form-login").classList.add("oculto");
      $("form-registro").classList.remove("oculto");
    };
  }
  if ($("btn-volver-login")) {
    $("btn-volver-login").onclick = () => {
      $("form-registro").classList.add("oculto");
      $("form-login").classList.remove("oculto");
    };
  }

  if ($("reg-num-doc")) {
    $("reg-num-doc").oninput = async (e) => {
      const tipo = $("reg-tipo-doc").value;
      const val = e.target.value.replace(/\D/g, "");
      e.target.value = val;
      const est = $("estado-consulta-dni");
      if (tipo === "DNI" && val.length === 8) {
        est.textContent = "Validando DNI...";
        est.className = "doc-estado cargando";
        const data = await consultarDocumentoPeru("DNI", val);
        if (data?.nombre) {
          $("reg-nombre").value = data.nombre;
          est.textContent = "DNI verificado.";
          est.className = "doc-estado ok";
        } else {
          est.textContent = "Ingresa tu nombre completo manualmente.";
          est.className = "doc-estado aviso";
        }
      } else {
        est.textContent = "";
      }
    };
  }

  if ($("form-login")) {
    $("form-login").onsubmit = async (e) => {
      e.preventDefault();
      try {
        estado.sesion = await iniciarSesion($("login-correo").value, $("login-clave").value);
        actualizarHeaderSesion();
        actualizarIndicadoresCarrito();
        cerrarTodoModal();
        mostrarToast(`Bienvenido, ${estado.sesion.nombre}`);
      } catch (err) {
        $("error-login").textContent = err.message;
        $("error-login").classList.remove("oculto");
      }
    };
  }

  if ($("form-registro")) {
    $("form-registro").onsubmit = async (e) => {
      e.preventDefault();
      try {
        estado.sesion = await registrarCliente({
          tipoDoc: $("reg-tipo-doc").value,
          numDoc: $("reg-num-doc").value,
          nombre: $("reg-nombre").value,
          telefono: $("reg-telefono").value,
          direccion: $("reg-direccion").value,
          correo: $("reg-correo").value,
          clave: $("reg-clave").value
        });
        actualizarHeaderSesion();
        actualizarIndicadoresCarrito();
        cerrarTodoModal();
        mostrarToast("Cuenta creada con éxito.");
      } catch (err) {
        $("error-registro").textContent = err.message;
        $("error-registro").classList.remove("oculto");
      }
    };
  }

  if ($("btn-cerrar-sesion")) {
    $("btn-cerrar-sesion").onclick = () => {
      cerrarSesionUsuario();
      estado.sesion = null;
      actualizarHeaderSesion();
      actualizarIndicadoresCarrito();
      mostrarToast("Sesión cerrada.");
    };
  }

  if ($("btn-mis-pedidos")) {
    $("btn-mis-pedidos").onclick = async () => {
      if (!estado.sesion) return;
      const pedidos = await obtenerPedidosPorCliente(estado.sesion.correo);
      $("titulo-modal-cuenta").textContent = "Mis Pedidos";
      $("contenido-modal-cuenta").innerHTML = pedidos.length
        ? pedidos.map(p => `<div class="box-panel"><strong>${p.codigo}</strong> • ${p.estado}<br><small>${formatoSol(p.total)} — ${p.items.length} artículo(s)</small></div>`).join("")
        : `<p style="color:var(--muted);">Aún no tienes pedidos registrados.</p>`;
      cerrarTodoModal();
      $("overlay").classList.remove("oculto");
      $("modal-cuenta").classList.remove("oculto");
    };
  }

  if ($("btn-favoritos")) {
    $("btn-favoritos").onclick = () => {
      const favs = estado.productos.filter(p => estado.favoritos.includes(p.id));
      $("titulo-modal-cuenta").textContent = "Mis Favoritos";
      $("contenido-modal-cuenta").innerHTML = favs.length
        ? favs.map(p => `<div class="box-panel" style="display:flex; justify-content:space-between; align-items:center;"><span>${p.titulo}</span><strong>${formatoSol(p.precio)}</strong></div>`).join("")
        : `<p style="color:var(--muted);">Aún no guardas productos favoritos.</p>`;
      cerrarTodoModal();
      $("overlay").classList.remove("oculto");
      $("modal-cuenta").classList.remove("oculto");
    };
  }

  if ($("btn-abrir-resena")) {
    $("btn-abrir-resena").onclick = () => {
      $("resena-producto-select").innerHTML = estado.productos.map(p => `<option value="${p.id}">${p.titulo}</option>`).join("");
      cerrarTodoModal();
      $("overlay").classList.remove("oculto");
      $("modal-resena").classList.remove("oculto");
    };
  }

  if ($("resena-foto-input")) {
    $("resena-foto-input").onchange = (e) => {
      const file = e.target.files?.[0];
      const prev = $("resena-foto-preview");
      if (!file) { prev.classList.add("oculto"); return; }
      const reader = new FileReader();
      reader.onload = () => {
        prev.src = reader.result;
        prev.classList.remove("oculto");
      };
      reader.readAsDataURL(file);
    };
  }

  if ($("form-resena")) {
    $("form-resena").onsubmit = async (e) => {
      e.preventDefault();
      const prodId = $("resena-producto-select").value;
      const prod = estado.productos.find(p => p.id === prodId);
      const prev = $("resena-foto-preview");
      await publicarResena({
        productoId: prodId,
        productoTitulo: prod?.titulo || "Artículo Hogar",
        autor: $("resena-autor").value.trim(),
        calificacion: Number($("resena-calificacion").value),
        comentario: $("resena-comentario").value.trim(),
        fotoBase64: !prev.classList.contains("oculto") ? prev.src : null
      });
      e.target.reset();
      prev.classList.add("oculto");
      cerrarTodoModal();
      await renderizarResenas();
      mostrarToast("Gracias por publicar tu reseña.");
    };
  }
}