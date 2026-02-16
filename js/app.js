// ========================
// Constantes y estado
// ========================

const LS_KEYS = {
  usuarios: 'inv_usuarios',
  productos: 'inv_productos',
  categorias: 'inv_categorias',
  movimientos: 'inv_movimientos',
  secuenciaEntradas: 'inv_seq_entradas',
  secuenciaSalidas: 'inv_seq_salidas',
  usuarioActual: 'inv_usuario_actual'
};

const ROLES = {
  admin: 'admin',
  empleado: 'empleado'
};

// Estructuras en memoria
let usuarios = [];
let productos = [];
let categorias = [];
let movimientos = [];
let secuenciaEntradas = 0;
let secuenciaSalidas = 0;
let usuarioActual = null;

// ========================
// Inicio
// ========================

document.addEventListener('DOMContentLoaded', () => {
  cargarDesdeLocalStorage();
  inicializarDatosDemo();
  inicializarEventos();
  renderizarApp();
});

// ========================
// Persistencia localStorage
// ========================

function cargarDesdeLocalStorage() {
  usuarios = JSON.parse(localStorage.getItem(LS_KEYS.usuarios) || '[]');   // [web:3][web:5]
  productos = JSON.parse(localStorage.getItem(LS_KEYS.productos) || '[]');
  categorias = JSON.parse(localStorage.getItem(LS_KEYS.categorias) || '[]');
  movimientos = JSON.parse(localStorage.getItem(LS_KEYS.movimientos) || '[]');
  secuenciaEntradas = parseInt(localStorage.getItem(LS_KEYS.secuenciaEntradas) || '0', 10);
  secuenciaSalidas = parseInt(localStorage.getItem(LS_KEYS.secuenciaSalidas) || '0', 10);
  usuarioActual = JSON.parse(localStorage.getItem(LS_KEYS.usuarioActual) || 'null');
}

function guardarEnLocalStorage() {
  localStorage.setItem(LS_KEYS.usuarios, JSON.stringify(usuarios));        // [web:4][web:10]
  localStorage.setItem(LS_KEYS.productos, JSON.stringify(productos));
  localStorage.setItem(LS_KEYS.categorias, JSON.stringify(categorias));
  localStorage.setItem(LS_KEYS.movimientos, JSON.stringify(movimientos));
  localStorage.setItem(LS_KEYS.secuenciaEntradas, String(secuenciaEntradas));
  localStorage.setItem(LS_KEYS.secuenciaSalidas, String(secuenciaSalidas));
  if (usuarioActual) {
    localStorage.setItem(LS_KEYS.usuarioActual, JSON.stringify(usuarioActual));
  } else {
    localStorage.removeItem(LS_KEYS.usuarioActual);
  }
}

// Carga datos demo mínimos
function inicializarDatosDemo() {
  if (usuarios.length === 0) {
    usuarios = [
      { id: 1, username: 'admin', password: 'admin123', rol: ROLES.admin },
      { id: 2, username: 'empleado', password: 'emp123', rol: ROLES.empleado }
    ];
  }

  if (categorias.length === 0) {
    categorias = [{ id: 1, nombre: 'General' }];
  }

  if (productos.length === 0) {
    productos = [{
      id: 1,
      codigo: 'P001',
      descripcion: 'Producto demo',
      categoriaId: 1,
      saldo: 0,
      costoUltimaCompra: 0,
      precioVenta: 10000,
      stockMinimo: 5
    }];
  }

  guardarEnLocalStorage();
}

// ========================
// Navegación / vistas
// ========================

function mostrarVista(idVista) {
  const vistas = [
    'viewLogin',
    'viewDashboard',
    'viewUsuarios',
    'viewProductos',
    'viewEntradas',
    'viewSalidas',
    'viewKardex',
    'viewExistencias'
  ];

  vistas.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;
    el.style.display = id === idVista ? '' : 'none';
  });
}

function actualizarNavbar() {
  const navbar = document.getElementById('mainNavbar');
  const adminOnly = document.querySelectorAll('.admin-only');
  const currentUserInfo = document.getElementById('currentUserInfo');

  if (!usuarioActual) {
    navbar.style.display = 'none';
    return;
  }

  navbar.style.display = '';
  currentUserInfo.textContent = `${usuarioActual.username} (${usuarioActual.rol})`;

  adminOnly.forEach(el => {
    el.style.display = usuarioActual.rol === ROLES.admin ? '' : 'none';
  });
}

function renderizarApp() {
  if (usuarioActual) {
    actualizarNavbar();
    renderizarUsuarios();
    renderizarCategorias();
    renderizarProductos();
    renderizarExistencias();
    actualizarDashboard();
    mostrarVista('viewDashboard');
    document.getElementById('viewLogin').style.display = 'none';
  } else {
    mostrarVista('viewLogin');
    document.getElementById('mainNavbar').style.display = 'none';
  }
}

// ========================
// Eventos globales
// ========================

function inicializarEventos() {
  inicializarEventosLogin();
  inicializarEventosNavbar();
  inicializarEventosUsuarios();
  inicializarEventosCategorias();
  inicializarEventosProductos();
  inicializarEventosEntradas();
  inicializarEventosSalidas();
  inicializarEventosKardex();
  inicializarEventosExistencias();
}

// ------------------------
// Login / Logout
// ------------------------

function inicializarEventosLogin() {
  const formLogin = document.getElementById('formLogin');
  const btnLoginCancel = document.getElementById('btnLoginCancel');
  const btnLogout = document.getElementById('btnLogout');

  formLogin.addEventListener('submit', (e) => {
    e.preventDefault();
    const username = document.getElementById('loginUsername').value.trim();
    const password = document.getElementById('loginPassword').value.trim();

    const user = usuarios.find(u => u.username === username && u.password === password);

    if (!user) {
      alert('Usuario o contraseña incorrectos');
      return;
    }

    usuarioActual = { id: user.id, username: user.username, rol: user.rol };
    guardarEnLocalStorage();
    formLogin.reset();
    renderizarApp();
  });

  btnLoginCancel.addEventListener('click', () => {
    formLogin.reset(); // limpia el formulario (restricción)
  });

  btnLogout.addEventListener('click', () => {
    usuarioActual = null;
    guardarEnLocalStorage();
    renderizarApp();
  });
}

function inicializarEventosNavbar() {
  document.querySelectorAll('a[data-view]').forEach(link => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      const view = link.getAttribute('data-view');
      mostrarVista(view);
      if (view === 'viewExistencias') {
        renderizarExistencias();
      }
    });
  });
}

// ------------------------
// Usuarios (admin)
// ------------------------

function inicializarEventosUsuarios() {
  const formUsuario = document.getElementById('formUsuario');
  const btnUsuarioNuevo = document.getElementById('btnUsuarioNuevo');

  if (!formUsuario) return;

  btnUsuarioNuevo.addEventListener('click', () => {
    limpiarFormularioUsuario();
  });

  formUsuario.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuarioActual || usuarioActual.rol !== ROLES.admin) {
      alert('No tiene permisos para gestionar usuarios');
      return;
    }

    const id = parseInt(document.getElementById('usuarioId').value || '0', 10);
    const username = document.getElementById('usuarioUsername').value.trim();
    const password = document.getElementById('usuarioPassword').value.trim();
    const rol = document.getElementById('usuarioRol').value;

    if (!username || !password || !rol) {
      alert('Complete todos los campos');
      return;
    }

    if (id === 0) {
      const nuevoId = usuarios.length ? Math.max(...usuarios.map(u => u.id)) + 1 : 1;
      usuarios.push({ id: nuevoId, username, password, rol });
    } else {
      const user = usuarios.find(u => u.id === id);
      if (!user) return;
      user.username = username;
      user.password = password;
      user.rol = rol;
    }

    guardarEnLocalStorage();
    renderizarUsuarios();
    limpiarFormularioUsuario();
  });
}

function renderizarUsuarios() {
  const tbody = document.querySelector('#tablaUsuarios tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  usuarios.forEach(user => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${user.username}</td>
      <td>${user.rol}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${user.id}">Editar</button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${user.id}">Eliminar</button>
      </td>`;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'), 10);
      const action = btn.getAttribute('data-action');
      if (action === 'edit') {
        editarUsuario(id);
      } else {
        eliminarUsuario(id);
      }
    });
  });
}

function limpiarFormularioUsuario() {
  document.getElementById('usuarioId').value = '';
  document.getElementById('usuarioUsername').value = '';
  document.getElementById('usuarioPassword').value = '';
  document.getElementById('usuarioRol').value = '';
}

function editarUsuario(id) {
  const user = usuarios.find(u => u.id === id);
  if (!user) return;
  document.getElementById('usuarioId').value = user.id;
  document.getElementById('usuarioUsername').value = user.username;
  document.getElementById('usuarioPassword').value = user.password;
  document.getElementById('usuarioRol').value = user.rol;
}

function eliminarUsuario(id) {
  if (!confirm('¿Eliminar usuario?')) return;
  usuarios = usuarios.filter(u => u.id !== id);
  guardarEnLocalStorage();
  renderizarUsuarios();
}

// ------------------------
// Categorías (modal, admin)
// ------------------------

function inicializarEventosCategorias() {
  const formCategoria = document.getElementById('formCategoria');
  const btnCategoriaNueva = document.getElementById('btnCategoriaNueva');
  if (!formCategoria) return;

  btnCategoriaNueva.addEventListener('click', () => {
    limpiarFormularioCategoria();
  });

  formCategoria.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuarioActual || usuarioActual.rol !== ROLES.admin) {
      alert('No tiene permisos para gestionar categorías');
      return;
    }

    const id = parseInt(document.getElementById('categoriaId').value || '0', 10);
    const nombre = document.getElementById('categoriaNombre').value.trim();

    if (!nombre) {
      alert('Ingrese un nombre');
      return;
    }

    if (id === 0) {
      const nuevoId = categorias.length ? Math.max(...categorias.map(c => c.id)) + 1 : 1;
      categorias.push({ id: nuevoId, nombre });
    } else {
      const cat = categorias.find(c => c.id === id);
      if (!cat) return;
      cat.nombre = nombre;
    }

    guardarEnLocalStorage();
    renderizarCategorias();
    renderizarProductos();
    limpiarFormularioCategoria();
  });
}

function renderizarCategorias() {
  const tbody = document.querySelector('#tablaCategorias tbody');
  const selectCategoriaProducto = document.getElementById('productoCategoriaId');

  if (tbody) {
    tbody.innerHTML = '';
    categorias.forEach(cat => {
      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td>${cat.nombre}</td>
        <td class="text-end">
          <button class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${cat.id}">Editar</button>
          <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${cat.id}">Eliminar</button>
        </td>`;
      tbody.appendChild(tr);
    });

    tbody.querySelectorAll('button[data-action]').forEach(btn => {
      btn.addEventListener('click', () => {
        const id = parseInt(btn.getAttribute('data-id'), 10);
        const action = btn.getAttribute('data-action');
        if (action === 'edit') {
          editarCategoria(id);
        } else {
          eliminarCategoria(id);
        }
      });
    });
  }

  if (selectCategoriaProducto) {
    selectCategoriaProducto.innerHTML = '';
    categorias.forEach(cat => {
      const opt = document.createElement('option');
      opt.value = String(cat.id);
      opt.textContent = cat.nombre;
      selectCategoriaProducto.appendChild(opt);
    });
  }
}

function limpiarFormularioCategoria() {
  document.getElementById('categoriaId').value = '';
  document.getElementById('categoriaNombre').value = '';
}

function editarCategoria(id) {
  const cat = categorias.find(c => c.id === id);
  if (!cat) return;
  document.getElementById('categoriaId').value = cat.id;
  document.getElementById('categoriaNombre').value = cat.nombre;
}

function eliminarCategoria(id) {
  const tieneProductos = productos.some(p => p.categoriaId === id);
  if (tieneProductos) {
    alert('No se puede eliminar la categoría porque tiene productos asociados');
    return;
  }
  if (!confirm('¿Eliminar categoría?')) return;
  categorias = categorias.filter(c => c.id !== id);
  guardarEnLocalStorage();
  renderizarCategorias();
}

// ------------------------
// Productos (admin)
// ------------------------

function inicializarEventosProductos() {
  const formProducto = document.getElementById('formProducto');
  const btnProductoNuevo = document.getElementById('btnProductoNuevo');
  if (!formProducto) return;

  btnProductoNuevo.addEventListener('click', () => {
    limpiarFormularioProducto();
  });

  formProducto.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuarioActual || usuarioActual.rol !== ROLES.admin) {
      alert('No tiene permisos para gestionar productos');
      return;
    }

    const id = parseInt(document.getElementById('productoId').value || '0', 10);
    const codigo = document.getElementById('productoCodigo').value.trim();
    const descripcion = document.getElementById('productoDescripcion').value.trim();
    const categoriaId = parseInt(document.getElementById('productoCategoriaId').value || '0', 10);
    const precioVenta = parseFloat(document.getElementById('productoPrecioVenta').value || '0');
    const stockMinimo = parseInt(document.getElementById('productoStockMinimo').value || '0', 10);

    if (!codigo || !descripcion || !categoriaId) {
      alert('Complete los campos obligatorios');
      return;
    }

    if (id === 0) {
      if (productos.some(p => p.codigo === codigo)) {
        alert('Ya existe un producto con ese código');
        return;
      }
      const nuevoId = productos.length ? Math.max(...productos.map(p => p.id)) + 1 : 1;
      productos.push({
        id: nuevoId,
        codigo,
        descripcion,
        categoriaId,
        saldo: 0,
        costoUltimaCompra: 0,
        precioVenta,
        stockMinimo
      });
    } else {
      const prod = productos.find(p => p.id === id);
      if (!prod) return;
      if (prod.codigo !== codigo && productos.some(p => p.codigo === codigo)) {
        alert('Ya existe un producto con ese código');
        return;
      }
      prod.codigo = codigo;
      prod.descripcion = descripcion;
      prod.categoriaId = categoriaId;
      // saldo y costoUltimaCompra solo se modifican con entradas (restricción)
      prod.precioVenta = precioVenta;
      prod.stockMinimo = stockMinimo;
    }

    guardarEnLocalStorage();
    renderizarProductos();
    renderizarExistencias();
    actualizarDashboard();
    limpiarFormularioProducto();
  });
}

function renderizarProductos() {
  const tbody = document.querySelector('#tablaProductos tbody');
  if (!tbody) return;
  tbody.innerHTML = '';

  productos.forEach(prod => {
    const cat = categorias.find(c => c.id === prod.categoriaId);
    const nombreCategoria = cat ? cat.nombre : 'N/A';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${prod.codigo}</td>
      <td>${prod.descripcion}</td>
      <td>${nombreCategoria}</td>
      <td class="text-end">${prod.saldo}</td>
      <td class="text-end">${prod.costoUltimaCompra.toFixed(2)}</td>
      <td class="text-end">${prod.precioVenta.toFixed(2)}</td>
      <td class="text-end">${prod.stockMinimo}</td>
      <td class="text-end">
        <button class="btn btn-sm btn-outline-primary me-1" data-action="edit" data-id="${prod.id}">Editar</button>
        <button class="btn btn-sm btn-outline-danger" data-action="delete" data-id="${prod.id}">Eliminar</button>
      </td>`;
    tbody.appendChild(tr);
  });

  tbody.querySelectorAll('button[data-action]').forEach(btn => {
    btn.addEventListener('click', () => {
      const id = parseInt(btn.getAttribute('data-id'), 10);
      const action = btn.getAttribute('data-action');
      if (action === 'edit') {
        editarProducto(id);
      } else {
        eliminarProducto(id);
      }
    });
  });
}

function limpiarFormularioProducto() {
  document.getElementById('productoId').value = '';
  document.getElementById('productoCodigo').value = '';
  document.getElementById('productoDescripcion').value = '';
  if (categorias.length) {
    document.getElementById('productoCategoriaId').value = String(categorias[0].id);
  }
  document.getElementById('productoSaldo').value = '0';
  document.getElementById('productoCostoUltimaCompra').value = '0';
  document.getElementById('productoPrecioVenta').value = '0';
  document.getElementById('productoStockMinimo').value = '0';
}

function editarProducto(id) {
  const prod = productos.find(p => p.id === id);
  if (!prod) return;
  document.getElementById('productoId').value = prod.id;
  document.getElementById('productoCodigo').value = prod.codigo;
  document.getElementById('productoDescripcion').value = prod.descripcion;
  document.getElementById('productoCategoriaId').value = String(prod.categoriaId);
  document.getElementById('productoSaldo').value = String(prod.saldo);
  document.getElementById('productoCostoUltimaCompra').value = String(prod.costoUltimaCompra);
  document.getElementById('productoPrecioVenta').value = String(prod.precioVenta);
  document.getElementById('productoStockMinimo').value = String(prod.stockMinimo);
}

function eliminarProducto(id) {
  if (!usuarioActual || usuarioActual.rol !== ROLES.admin) {
    alert('No tiene permisos para eliminar productos');
    return;
  }
  if (!confirm('¿Eliminar producto?')) return;
  productos = productos.filter(p => p.id !== id);
  movimientos = movimientos.filter(m => m.productoId !== id);
  guardarEnLocalStorage();
  renderizarProductos();
  renderizarExistencias();
  actualizarDashboard();
}

// ------------------------
// Entradas de inventario
// ------------------------

function inicializarEventosEntradas() {
  const formEntrada = document.getElementById('formEntrada');
  if (!formEntrada) return;

  actualizarNumeroEntrada();
  document.getElementById('entradaFecha').value = obtenerFechaActual();

  formEntrada.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuarioActual) {
      alert('Debe iniciar sesión');
      return;
    }

    const numero = secuenciaEntradas + 1;
    const fecha = document.getElementById('entradaFecha').value;
    const textoProducto = document.getElementById('entradaProductoTexto').value.trim();
    const prod = buscarProductoPorCodigoDescripcion(textoProducto);
    const cantidad = parseInt(document.getElementById('entradaCantidad').value || '0', 10);
    const costoUnitario = parseFloat(document.getElementById('entradaCostoUnitario').value || '0');
    const observacion = document.getElementById('entradaObservacion').value.trim();

    if (!fecha || !prod || !cantidad || !costoUnitario) {
      alert('Complete todos los datos');
      return;
    }

    // Documentos de entrada suman existencias y costos
    prod.saldo += cantidad;
    prod.costoUltimaCompra = costoUnitario;

    movimientos.push({
      id: generarIdMovimiento(),
      tipoDocumento: 'entrada',
      numeroDocumento: numero,
      fecha,
      productoId: prod.id,
      cantidad,
      costoUnitario,
      observacion,
      usuarioId: usuarioActual.id
    });

    secuenciaEntradas = numero;
    guardarEnLocalStorage();
    actualizarNumeroEntrada();
    renderizarProductos();
    renderizarExistencias();
    actualizarDashboard();
    alert('Entrada registrada correctamente');
    formEntrada.reset();
    document.getElementById('entradaFecha').value = obtenerFechaActual();
  });

  document.getElementById('entradaProductoTexto').addEventListener('blur', () => {
    const texto = document.getElementById('entradaProductoTexto').value.trim();
    const prod = buscarProductoPorCodigoDescripcion(texto);
    document.getElementById('entradaProductoDescripcion').textContent = prod ? prod.descripcion : '';
  });
}

function actualizarNumeroEntrada() {
  const input = document.getElementById('entradaNumero');
  if (input) input.value = secuenciaEntradas + 1;
}

// ------------------------
// Salidas / ajustes
// ------------------------

function inicializarEventosSalidas() {
  const formSalida = document.getElementById('formSalida');
  if (!formSalida) return;

  actualizarNumeroSalida();
  document.getElementById('salidaFecha').value = obtenerFechaActual();

  formSalida.addEventListener('submit', (e) => {
    e.preventDefault();
    if (!usuarioActual) {
      alert('Debe iniciar sesión');
      return;
    }

    const numero = secuenciaSalidas + 1;
    const fecha = document.getElementById('salidaFecha').value;
    const textoProducto = document.getElementById('salidaProductoTexto').value.trim();
    const prod = buscarProductoPorCodigoDescripcion(textoProducto);
    const cantidad = parseInt(document.getElementById('salidaCantidad').value || '0', 10);
    const tipo = document.getElementById('salidaTipo').value;
    const observacion = document.getElementById('salidaObservacion').value.trim();

    if (!fecha || !prod || !cantidad || !tipo) {
      alert('Complete todos los datos');
      return;
    }

    // Restricción: saldo 0 o igual a stock mínimo no permite salida/ajuste
    if (prod.saldo === 0 || prod.saldo === prod.stockMinimo) {
      alert('No se puede realizar la operación: saldo igual a cero o al stock mínimo');
      return;
    }

    if (cantidad > prod.saldo) {
      alert('No hay saldo suficiente para la salida');
      return;
    }

    // Documentos de salida restan existencias (y costo se mantiene)
    prod.saldo -= cantidad;

    movimientos.push({
      id: generarIdMovimiento(),
      tipoDocumento: 'salida',
      numeroDocumento: numero,
      fecha,
      productoId: prod.id,
      cantidad: -cantidad,
      costoUnitario: prod.costoUltimaCompra,
      tipoSalida: tipo,
      observacion,
      usuarioId: usuarioActual.id
    });

    secuenciaSalidas = numero;
    guardarEnLocalStorage();
    actualizarNumeroSalida();
    renderizarProductos();
    renderizarExistencias();
    actualizarDashboard();
    alert('Salida/Ajuste registrado correctamente');
    formSalida.reset();
    document.getElementById('salidaFecha').value = obtenerFechaActual();
  });

  document.getElementById('salidaProductoTexto').addEventListener('blur', () => {
    const texto = document.getElementById('salidaProductoTexto').value.trim();
    const prod = buscarProductoPorCodigoDescripcion(texto);
    document.getElementById('salidaProductoDescripcion').textContent = prod ? prod.descripcion : '';
  });
}

function actualizarNumeroSalida() {
  const input = document.getElementById('salidaNumero');
  if (input) input.value = secuenciaSalidas + 1;
}

// ------------------------
// Kardex (consulta + imprimir/PDF)
// ------------------------

function inicializarEventosKardex() {
  const formKardexFiltro = document.getElementById('formKardexFiltro');
  const btnKardexCerrar = document.getElementById('btnKardexCerrar');
  const btnKardexImprimir = document.getElementById('btnKardexImprimir');
  const btnKardexPdf = document.getElementById('btnKardexPdf');

  if (!formKardexFiltro) return;

  formKardexFiltro.addEventListener('submit', (e) => {
    e.preventDefault();
    consultarKardex();
  });

  btnKardexCerrar.addEventListener('click', () => {
    document.getElementById('kardexCodigo').value = '';
    document.getElementById('kardexDescripcion').value = '';
    document.getElementById('kardexResultadosContainer').innerHTML = '';
  });

  btnKardexImprimir.addEventListener('click', () => {
    window.print(); // opción simple para impresión/PDF del navegador [web:15]
  });

  btnKardexPdf.addEventListener('click', () => {
    // Ejemplo mínimo con jsPDF (podrías generar desde HTML)
    const { jsPDF } = window.jspdf;
    const doc = new jsPDF();
    doc.text('Kardex de inventario (exportar tabla HTML detallada aquí)', 10, 10); // [web:9][web:12]
    doc.save('kardex.pdf');
  });
}

function consultarKardex() {
  const codigo = document.getElementById('kardexCodigo').value.trim().toLowerCase();
  const descripcion = document.getElementById('kardexDescripcion').value.trim().toLowerCase();
  const container = document.getElementById('kardexResultadosContainer');

  let productosFiltrados = productos;
  if (codigo) {
    productosFiltrados = productosFiltrados.filter(p => p.codigo.toLowerCase().includes(codigo));
  }
  if (descripcion) {
    productosFiltrados = productosFiltrados.filter(p => p.descripcion.toLowerCase().includes(descripcion));
  }

  if (productosFiltrados.length === 0) {
    container.innerHTML = '<div class="alert alert-info">No se encontraron productos.</div>';
    return;
  }

  let html = '';
  productosFiltrados.forEach(prod => {
    const movs = movimientos
      .filter(m => m.productoId === prod.id)
      .sort((a, b) => a.fecha.localeCompare(b.fecha));

    html += `
      <h6 class="mt-3">${prod.codigo} - ${prod.descripcion}</h6>
      <div class="table-responsive">
        <table class="table table-sm table-bordered align-middle">
          <thead class="table-light">
            <tr>
              <th>Fecha</th>
              <th>Tipo doc.</th>
              <th>No.</th>
              <th class="text-end">Cantidad</th>
              <th class="text-end">Costo unit.</th>
              <th>Observación</th>
            </tr>
          </thead>
          <tbody>
    `;

    if (movs.length === 0) {
      html += `
        <tr>
          <td colspan="6" class="text-center text-muted">Sin movimientos</td>
        </tr>`;
    } else {
      movs.forEach(m => {
        html += `
          <tr>
            <td>${m.fecha}</td>
            <td>${m.tipoDocumento}</td>
            <td>${m.numeroDocumento}</td>
            <td class="text-end">${m.cantidad}</td>
            <td class="text-end">${m.costoUnitario.toFixed(2)}</td>
            <td>${m.observacion || ''}</td>
          </tr>`;
      });
    }

    html += `
          </tbody>
        </table>
      </div>`;
  });

  container.innerHTML = html;
}

// ------------------------
// Consulta de existencias
// ------------------------

function inicializarEventosExistencias() {
  const formExistencias = document.getElementById('formExistencias');
  if (!formExistencias) return;

  formExistencias.addEventListener('submit', (e) => {
    e.preventDefault();
    renderizarExistencias();
  });
}

function renderizarExistencias() {
  const tbody = document.querySelector('#tablaExistencias tbody');
  if (!tbody) return;

  const codigo = document.getElementById('existenciasCodigo').value.trim().toLowerCase();
  const descripcion = document.getElementById('existenciasDescripcion').value.trim().toLowerCase();

  let lista = productos;
  if (codigo) {
    lista = lista.filter(p => p.codigo.toLowerCase().includes(codigo));
  }
  if (descripcion) {
    lista = lista.filter(p => p.descripcion.toLowerCase().includes(descripcion));
  }

  tbody.innerHTML = '';
  lista.forEach(prod => {
    const cat = categorias.find(c => c.id === prod.categoriaId);
    const nombreCategoria = cat ? cat.nombre : 'N/A';
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${prod.codigo}</td>
      <td>${prod.descripcion}</td>
      <td>${nombreCategoria}</td>
      <td class="text-end">${prod.saldo}</td>
      <td class="text-end">${prod.stockMinimo}</td>`;
    tbody.appendChild(tr);
  });
}

// ------------------------
// Dashboard
// ------------------------

function actualizarDashboard() {
  const totalProductos = productos.length;
  const totalExistencias = productos.reduce((acc, p) => acc + p.saldo, 0);
  const totalMovimientos = movimientos.length;

  document.getElementById('dashTotalProductos').textContent = totalProductos;
  document.getElementById('dashTotalExistencias').textContent = totalExistencias;
  document.getElementById('dashTotalMovimientos').textContent = totalMovimientos;
}

// ------------------------
// Helpers
// ------------------------

function obtenerFechaActual() {
  const hoy = new Date();
  const yyyy = hoy.getFullYear();
  const mm = String(hoy.getMonth() + 1).padStart(2, '0');
  const dd = String(hoy.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

function buscarProductoPorCodigoDescripcion(texto) {
  const t = texto.toLowerCase();
  let prod = productos.find(p => p.codigo.toLowerCase() === t);
  if (!prod) {
    prod = productos.find(p => p.descripcion.toLowerCase().includes(t));
  }
  return prod || null;
}

function generarIdMovimiento() {
  return movimientos.length ? Math.max(...movimientos.map(m => m.id)) + 1 : 1;
}
