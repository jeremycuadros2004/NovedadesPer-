// ============================================================================
// CAPA DE DATOS Y FIREBASE FIRESTORE - NOVEDADES (TIENDA DE HOGAR PERÚ)
// ============================================================================
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.5/firebase-app.js";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  runTransaction
} from "https://www.gstatic.com/firebasejs/10.12.5/firebase-firestore.js";

const firebaseConfig = {
  apiKey: "AIzaSyA8qBBVvd-ai_HhEicuS41CNJWL3JUuXCE",
  authDomain: "novedades-tienda.firebaseapp.com",
  projectId: "novedades-tienda",
  storageBucket: "novedades-tienda.firebasestorage.app",
  messagingSenderId: "163590457528",
  appId: "1:163590457528:web:430dee38f35c09ddfb0c4d"
};

const app = initializeApp(firebaseConfig);
const db = getFirestore(app);

const DECOLECTA_TOKEN = "sk_22873.ApQRnU3b9TpVGNgmwIOjGge3uE6Cs5OW";
const CLAVE_SESION = "novedades_sesion_activa_v2";
const IMAGEN_RESPALDO_HOGAR = "https://images.unsplash.com/photo-1584990347449-a8f1f3e3b0f5?auto=format&fit=crop&w=800&q=80";

const PRODUCTOS_INICIALES = [
  {
    id: "prod-cocina-01",
    titulo: "Set Hermético Organizador de Cocina x6",
    categoria: "Cocina",
    precio: 64.90,
    precioAntes: 85.00,
    stock: 18,
    rating: 4.9,
    totalResenas: 34,
    medidas: "2x 500ml, 2x 1000ml, 2x 1800ml",
    variantes: ["Tapa Transparente", "Tapa Negra Mate"],
    imagen: "https://images.unsplash.com/photo-1584990347449-a8f1f3e3b0f5?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1584990347449-a8f1f3e3b0f5?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Contenedores apilables libres de BPA con cierre hermético de silicona para conservar menestras, cereales y secos.",
    specs: ["Material acrílico libre de BPA", "Cierre hermético antiderrame", "Incluye etiquetas reutilizables"]
  },
  {
    id: "prod-org-02",
    titulo: "Organizador Giratorio Multiusos 360°",
    categoria: "Organización",
    precio: 34.90,
    precioAntes: 45.00,
    stock: 24,
    rating: 4.8,
    totalResenas: 21,
    medidas: "Diámetro 28 cm x Alto 9 cm",
    variantes: ["Blanco", "Transparente"],
    imagen: "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1595428774223-ef52624120d2?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Bandeja giratoria antideslizante ideal para especias en alacena, refrigeradora o artículos de baño.",
    specs: ["Base giratoria suave de acero", "Borde elevado anticaídas", "Fácil lavado con agua"]
  },
  {
    id: "prod-ilum-03",
    titulo: "Lámpara LED Recargable con Sensor de Movimiento",
    categoria: "Iluminación",
    precio: 39.90,
    precioAntes: 52.00,
    stock: 15,
    rating: 4.9,
    totalResenas: 42,
    medidas: "30 cm largo x 4 cm ancho",
    variantes: ["Luz Cálida 3000K", "Luz Blanca 6000K"],
    imagen: "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1513506003901-1e6a229e2d15?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Barra LED magnética inalámbrica para clósets, escaleras y reposteros bajos. Se instala sin taladro.",
    specs: ["Batería recargable USB-C", "Instalación magnética adhesiva 3M", "Modo sensor automático o fijo"]
  },
  {
    id: "prod-deco-04",
    titulo: "Difusor Ultrasónico Aroma y Humidificador Madera",
    categoria: "Decoración",
    precio: 59.90,
    precioAntes: 79.00,
    stock: 11,
    rating: 4.9,
    totalResenas: 28,
    medidas: "Capacidad 400 ml • 16 x 14 cm",
    variantes: ["Madera Clara", "Madera Oscura"],
    imagen: "https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1602928321679-560bb453f190?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Aromatizador silencioso con luz LED ambiental de 7 tonos y apagado automático al quedarse sin agua.",
    specs: ["Temporizador 1h / 3h / 6h", "Funcionamiento ultra silencioso", "Incluye cable adaptador"]
  },
  {
    id: "prod-smart-05",
    titulo: "Enchufe Inteligente Wi-Fi con Medidor de Consumo",
    categoria: "Smart Home",
    precio: 44.90,
    precioAntes: 58.00,
    stock: 20,
    rating: 4.8,
    totalResenas: 19,
    medidas: "Estándar 220V Perú • Soporta hasta 16A",
    variantes: ["Pack x1 Unidad", "Pack x2 Unidades"],
    imagen: "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1558002038-1055907df827?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Enciende y programa tus electrodomésticos desde el celular. Compatible con Alexa y Google Home.",
    specs: ["App Smart Life / Tuya", "Programación horaria y temporizador", "Monitoreo de consumo eléctrico"]
  },
  {
    id: "prod-limp-06",
    titulo: "Mopa Giratoria con Balde Escurridor Doble Compartimento",
    categoria: "Limpieza",
    precio: 74.90,
    precioAntes: 95.00,
    stock: 9,
    rating: 4.9,
    totalResenas: 31,
    medidas: "Balde 8L • Mango acero 128 cm",
    variantes: ["Gris / Turquesa"],
    imagen: "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80",
    imagenes: [
      "https://images.unsplash.com/photo-1581578731548-c64695cc6952?auto=format&fit=crop&w=800&q=80"
    ],
    descripcion: "Sistema de lavado y secado vertical sin mojarse las manos. Incluye 2 paños de microfibra lavables.",
    specs: ["Cabezal plano giratorio 360°", "Desagüe inferior integrado", "2 repuestos de microfibra"]
  }
];

const CUPONES_INICIALES = [
  { codigo: "HOGAR10", porcentaje: 10, minimo: 60, activo: true },
  { codigo: "BIENVENIDO15", porcentaje: 15, minimo: 120, activo: true }
];

// -------------------- INICIALIZACIÓN BASE --------------------
export async function inicializarDatosBase() {
  try {
    const prodsSnap = await getDocs(collection(db, "productos"));
    if (prodsSnap.empty) {
      for (const p of PRODUCTOS_INICIALES) {
        await setDoc(doc(db, "productos", p.id), p);
      }
    }

    const cupSnap = await getDocs(collection(db, "cupones"));
    if (cupSnap.empty) {
      for (const c of CUPONES_INICIALES) {
        await setDoc(doc(db, "cupones", c.codigo), c);
      }
    }

    const admins = [
      {
        correo: "jeremy@novedades.pe",
        nombre: "Jeremy Rodríguez (Admin)",
        telefono: "997530049",
        direccion: "Lima, Perú",
        tipoDoc: "DNI",
        numDoc: "",
        clave: "Admin2026*",
        rol: "admin"
      },
      {
        correo: "primo@novedades.pe",
        nombre: "Co-Administrador Novedades",
        telefono: "997530049",
        direccion: "Lima, Perú",
        tipoDoc: "DNI",
        numDoc: "",
        clave: "Admin2026*",
        rol: "admin"
      }
    ];

    for (const adm of admins) {
      const ref = doc(db, "usuarios", adm.correo);
      const snap = await getDoc(ref);
      if (!snap.exists()) {
        await setDoc(ref, adm);
      }
    }
  } catch (err) {
    console.warn("Aviso al inicializar datos base en Firestore:", err);
  }
}

// -------------------- PRODUCTOS --------------------
export async function obtenerProductos() {
  const snap = await getDocs(collection(db, "productos"));
  if (snap.empty) return PRODUCTOS_INICIALES;

  return snap.docs.map(d => {
    const raw = d.data();
    const imagenPrincipal = raw.imagen || raw.img || raw.foto || IMAGEN_RESPALDO_HOGAR;
    return {
      ...raw,
      id: d.id,
      titulo: raw.titulo || raw.nombre || "Artículo para el hogar",
      categoria: raw.categoria || "Hogar",
      precio: Number(raw.precio || 0),
      precioAntes: Number(raw.precioAntes || raw.precioOriginal || 0),
      stock: Number(raw.stock ?? 10),
      rating: Number(raw.rating || 4.9),
      totalResenas: Number(raw.totalResenas || 12),
      medidas: raw.medidas || "",
      variantes: Array.isArray(raw.variantes) ? raw.variantes : [],
      imagen: imagenPrincipal,
      imagenes: Array.isArray(raw.imagenes) && raw.imagenes.length ? raw.imagenes : [imagenPrincipal],
      descripcion: raw.descripcion || "",
      specs: Array.isArray(raw.specs) && raw.specs.length ? raw.specs : ["Garantía Novedades Perú"]
    };
  });
}

export async function guardarProductoAdmin(producto) {
  const id = producto.id || `prod-${Date.now()}`;
  const payload = {
    id,
    titulo: producto.titulo,
    categoria: producto.categoria,
    precio: Number(producto.precio),
    precioAntes: Number(producto.precioAntes || 0),
    stock: Number(producto.stock),
    rating: Number(producto.rating || 4.9),
    totalResenas: Number(producto.totalResenas || 10),
    medidas: producto.medidas || "",
    variantes: Array.isArray(producto.variantes) ? producto.variantes : [],
    imagen: producto.imagen,
    imagenes: producto.imagenes?.length ? producto.imagenes : [producto.imagen],
    descripcion: producto.descripcion || "",
    specs: Array.isArray(producto.specs) ? producto.specs : ["Garantía Novedades Perú"]
  };
  await setDoc(doc(db, "productos", id), payload);
  return payload;
}

export async function actualizarStockAdmin(id, nuevoStock) {
  await updateDoc(doc(db, "productos", id), { stock: Math.max(0, Number(nuevoStock)) });
}

export async function eliminarProductoAdmin(id) {
  await deleteDoc(doc(db, "productos", id));
}

// -------------------- USUARIOS Y SESIÓN --------------------
export function obtenerSesionActual() {
  try {
    return JSON.parse(localStorage.getItem(CLAVE_SESION) || "null");
  } catch {
    return null;
  }
}

export function cerrarSesionUsuario() {
  localStorage.removeItem(CLAVE_SESION);
}

export async function iniciarSesion(correo, clave) {
  const email = (correo || "").trim().toLowerCase();
  const snap = await getDoc(doc(db, "usuarios", email));
  if (!snap.exists()) throw new Error("No existe una cuenta con ese correo.");
  const user = snap.data();
  if (user.clave !== clave) throw new Error("Contraseña incorrecta.");
  const sesion = { ...user };
  delete sesion.clave;
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

export async function registrarCliente(datos) {
  const email = (datos.correo || "").trim().toLowerCase();
  if (!email) throw new Error("Ingresa un correo válido.");
  const ref = doc(db, "usuarios", email);
  const existe = await getDoc(ref);
  if (existe.exists()) throw new Error("Ese correo ya está registrado.");

  const nuevo = {
    correo: email,
    nombre: datos.nombre.trim(),
    telefono: datos.telefono.trim(),
    direccion: datos.direccion.trim(),
    tipoDoc: datos.tipoDoc || "DNI",
    numDoc: (datos.numDoc || "").trim(),
    clave: datos.clave,
    rol: "cliente",
    creadoEn: new Date().toISOString()
  };
  await setDoc(ref, nuevo);
  const sesion = { ...nuevo };
  delete sesion.clave;
  localStorage.setItem(CLAVE_SESION, JSON.stringify(sesion));
  return sesion;
}

export async function obtenerUsuariosAdmin() {
  const snap = await getDocs(collection(db, "usuarios"));
  return snap.docs.map(d => {
    const u = d.data();
    delete u.clave;
    return u;
  });
}

export async function cambiarRolUsuarioAdmin(correo, nuevoRol) {
  await updateDoc(doc(db, "usuarios", correo), { rol: nuevoRol });
}

// -------------------- PEDIDOS Y DESCUENTO DE STOCK --------------------
export async function registrarPedidoConStock(datosPedido) {
  const codigo = `NOV-${Math.floor(100000 + Math.random() * 900000)}`;

  await runTransaction(db, async (transaction) => {
    const lecturas = [];
    for (const item of datosPedido.items) {
      const prodRef = doc(db, "productos", item.id);
      const prodSnap = await transaction.get(prodRef);
      if (!prodSnap.exists()) {
        throw new Error(`El producto "${item.titulo}" ya no está disponible.`);
      }
      const stockActual = Number(prodSnap.data().stock || 0);
      if (stockActual < item.cantidad) {
        throw new Error(`Stock insuficiente para "${item.titulo}". Quedan ${stockActual}.`);
      }
      lecturas.push({ ref: prodRef, nuevoStock: stockActual - item.cantidad });
    }

    for (const l of lecturas) {
      transaction.update(l.ref, { stock: l.nuevoStock });
    }
  });

  const pedidoCompleto = {
    codigo,
    ...datosPedido,
    estado: "Pendiente de confirmación",
    fecha: new Date().toISOString()
  };

  await setDoc(doc(db, "pedidos", codigo), pedidoCompleto);
  return pedidoCompleto;
}

export async function obtenerPedidosAdmin() {
  const snap = await getDocs(collection(db, "pedidos"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
}

export async function obtenerPedidosPorCliente(correo) {
  const q = query(collection(db, "pedidos"), where("cliente.correo", "==", correo));
  const snap = await getDocs(q);
  return snap.docs
    .map(d => d.data())
    .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
}

export async function actualizarEstadoPedidoAdmin(codigo, nuevoEstado) {
  await updateDoc(doc(db, "pedidos", codigo), { estado: nuevoEstado });
}

export async function actualizarPedidoAdmin(codigo, cambios) {
  await updateDoc(doc(db, "pedidos", codigo), cambios);
}

export async function eliminarPedidoAdmin(codigo) {
  await deleteDoc(doc(db, "pedidos", codigo));
}

// -------------------- CUPONES --------------------
export async function validarCupon(codigoRaw, subtotal) {
  const codigo = (codigoRaw || "").trim().toUpperCase();
  if (!codigo) throw new Error("Ingresa un código de cupón.");
  const snap = await getDoc(doc(db, "cupones", codigo));
  if (!snap.exists()) throw new Error("El cupón ingresado no existe.");
  const cup = snap.data();
  if (!cup.activo) throw new Error("Este cupón ya no se encuentra activo.");
  if (subtotal < Number(cup.minimo || 0)) {
    throw new Error(`Este cupón aplica desde compras de S/ ${Number(cup.minimo).toFixed(2)}.`);
  }
  return cup;
}

export async function obtenerCuponesAdmin() {
  const snap = await getDocs(collection(db, "cupones"));
  return snap.docs.map(d => d.data());
}

export async function guardarCuponAdmin(cupon) {
  const codigo = cupon.codigo.trim().toUpperCase();
  await setDoc(doc(db, "cupones", codigo), {
    codigo,
    porcentaje: Number(cupon.porcentaje),
    minimo: Number(cupon.minimo || 0),
    activo: cupon.activo !== false
  });
}

export async function eliminarCuponAdmin(codigo) {
  await deleteDoc(doc(db, "cupones", codigo));
}

// -------------------- RESEÑAS --------------------
export async function obtenerResenasPublicas() {
  const snap = await getDocs(collection(db, "resenas"));
  return snap.docs
    .map(d => ({ id: d.id, ...d.data() }))
    .sort((a, b) => (b.fecha || "").localeCompare(a.fecha || ""));
}

export async function publicarResena(resena) {
  await addDoc(collection(db, "resenas"), {
    ...resena,
    fecha: new Date().toISOString()
  });
}

export async function eliminarResenaAdmin(id) {
  await deleteDoc(doc(db, "resenas", id));
}

// -------------------- CONSULTA DNI / RUC PERÚ (DECOLECTA) --------------------
export async function consultarDocumentoPeru(tipo, numero) {
  const clean = (numero || "").replace(/\D/g, "");
  if (tipo === "DNI" && clean.length !== 8) return null;
  if (tipo === "RUC" && clean.length !== 11) return null;

  try {
    const endpoint = tipo === "DNI"
      ? `https://api.decolecta.com/v1/reniec/dni?numero=${clean}`
      : `https://api.decolecta.com/v1/sunat/ruc?numero=${clean}`;

    const res = await fetch(endpoint, {
      method: "GET",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${DECOLECTA_TOKEN}`
      }
    });

    if (!res.ok) return null;
    const data = await res.json();

    if (tipo === "DNI") {
      const nombreCompleto = data.full_name
        || [data.first_name, data.first_last_name, data.second_last_name].filter(Boolean).join(" ")
        || data.nombre;
      return nombreCompleto ? { nombre: nombreCompleto.trim() } : null;
    }

    if (tipo === "RUC") {
      const razon = data.razon_social || data.razonSocial || data.nombre;
      if (!razon) return null;
      return {
        razonSocial: razon.trim(),
        direccion: (data.direccion || "").trim()
      };
    }
  } catch {
    return null;
  }
  return null;
}