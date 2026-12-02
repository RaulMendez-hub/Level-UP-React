
/**
 * @typedef {'consolas'|'accesorios'|'computadores'|'sillas'|'juegosMesa'|'merch'} Categoria
 * @typedef {{ id: number, categoria: Categoria, nombre: string, descripcion: string, precio: number, imagen?: string }} Producto
 * @typedef {{ id: number, nombre: string, descripcion: string, fechaInicio: string, fechaFin: string, fechaTexto?: string, lugar: string, urlUbicacion?: string, imagen?: string }} Evento
 * @typedef {{ id: number, titulo: string, descripcion: string, imagen?: string }} Noticia
 * @typedef {'administrador'|'vendedor'|'cliente'} Rol
 * @typedef {{ id: number, nombre: string, email: string, rol: Rol }} Usuario
 * @typedef {{ id: number, productoId: number, cantidad: number }} ItemCarro
 * @typedef {{ nombre: string, email: string, telefono: string, region: string, comuna: string, calle: string, numero: string, departamento?: string, referencias?: string }} DatosEntrega
 */


//  Utilidades


/** Categorías de producto**/
export const CATEGORIAS = Object.freeze({
  consolas: 'Consolas',
  accesorios: 'Accesorios',
  computadores: 'Computadores Gamer',
  sillas: 'Sillas Gamer',
  juegosMesa: 'Juegos de mesa',
  merch: 'Merch',
})

/** Roles de usuario. */
export const ROLES = Object.freeze({
  administrador: 'Administrador',
  vendedor: 'Vendedor',
  cliente: 'Cliente',
})

/** Regiones de Chile, para el formulario de entrega. */
export const REGIONES = Object.freeze([
  'Arica y Parinacota',
  'Tarapacá',
  'Antofagasta',
  'Atacama',
  'Coquimbo',
  'Valparaíso',
  'Metropolitana de Santiago',
  'Libertador General Bernardo O’Higgins',
  'Maule',
  'Ñuble',
  'Biobío',
  'La Araucanía',
  'Los Ríos',
  'Los Lagos',
  'Aysén del General Carlos Ibáñez del Campo',
  'Magallanes y de la Antártica Chilena',
])

const formatoCLP = new Intl.NumberFormat('es-CL', { style: 'currency', currency: 'CLP' })

/** Da formato de pesos chilenos. */
export const formatearPrecio = (valor) => formatoCLP.format(valor)

/** Minúsculas y sin tildes, para búsquedas. */
const normalizar = (texto) =>
  String(texto)
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const exigirTexto = (valor, campo) => {
  if (typeof valor !== 'string' || valor.trim() === '') {
    throw new Error(`El campo "${campo}" es obligatorio.`)
  }
}

const exigirCantidad = (cantidad) => {
  if (!Number.isInteger(cantidad) || cantidad < 1) {
    throw new Error('La cantidad debe ser un número entero mayor o igual a 1.')
  }
}


//  Fábrica de colecciones (CRUD)


/**
 * Crea una colección en memoria con las operaciones CRUD.
 *
 * @template {{ id: number }} T  
 * @param {string} nombre
 * @param {T[]} datosIniciales  
 * @param {object} [opciones]
 * @param {(registro: T, otros: T[]) => void} [opciones.validar]
 *       
 */
const crearColeccion = (nombre, datosIniciales, { validar } = {}) => {
  const copiarIniciales = () => datosIniciales.map((registro) => ({ ...registro }))
  const calcularSiguienteId = (lista) => lista.reduce((max, r) => Math.max(max, r.id), 0) + 1

  let registros = copiarIniciales()
  let siguienteId = calcularSiguienteId(registros)

  // Aviso de cambios: permite que la pantalla se actualice sola (ver useCarro.ts)
  const oyentes = new Set()
  let version = 0
  const avisarCambio = () => {
    version += 1
    oyentes.forEach((oyente) => oyente())
  }

  /** Entrega una copia profunda para que nadie modifique el original. */
  const exponer = (registro) => {
    return /** @type {T} */ (structuredClone(registro))
  }

  const buscarIndice = (id) => registros.findIndex((r) => r.id === Number(id))

  const validarRegistro = (registro) =>
    validar?.(registro, registros.filter((r) => r.id !== registro.id))

  return {
    nombre,

    /** CREATE: agrega un registro. El id siempre se genera automáticamente. */
    crear(/** @type {Omit<T, 'id'>} */ datos) {
      const nuevo = /** @type {T} */ (structuredClone({ ...datos, id: siguienteId }))
      validarRegistro(nuevo)
      registros.push(nuevo)
      siguienteId += 1
      avisarCambio()
      return exponer(nuevo)
    },

    /**
     * READ: lista los registros. `filtro` es una función (registro) => boolean.
     * @param {(registro: T) => boolean} [filtro]
     */
    leerTodos(filtro) {
      const lista = typeof filtro === 'function' ? registros.filter(filtro) : registros
      return lista.map(exponer)
    },

    /** READ: busca un registro por id (acepta número o texto, como el de la URL). */
    leerPorId(/** @type {number | string} */ id) {
      const registro = registros[buscarIndice(id)]
      return registro ? exponer(registro) : null
    },

    /** UPDATE: modifica solo los campos indicados. El id no se puede cambiar. */
    actualizar(/** @type {number | string} */ id, /** @type {Partial<Omit<T, 'id'>>} */ cambios) {
      const indice = buscarIndice(id)
      if (indice === -1) return null
      const actualizado = structuredClone({ ...registros[indice], ...cambios, id: registros[indice].id })
      validarRegistro(actualizado)
      registros[indice] = actualizado
      avisarCambio()
      return exponer(actualizado)
    },

    /** DELETE: elimina un registro y lo devuelve (o null si no existía). */
    eliminar(/** @type {number | string} */ id) {
      const indice = buscarIndice(id)
      if (indice === -1) return null
      const [eliminado] = registros.splice(indice, 1)
      avisarCambio()
      return exponer(eliminado)
    },

    /**
     * Reemplaza todo el contenido por la lista que entrega el backend (ya validada por el servidor).
     * Así la pantalla muestra los datos reales de la base de datos.
     */
    reemplazar(/** @type {T[]} */ lista) {
      registros = lista.map((registro) => structuredClone(registro))
      siguienteId = calcularSiguienteId(registros)
      avisarCambio()
    },

    /** Agrega o reemplaza un registro que ya viene con su id desde el backend. */
    guardarRemoto(/** @type {T} */ registro) {
      const copia = structuredClone(registro)
      const indice = buscarIndice(copia.id)
      if (indice === -1) registros.push(copia)
      else registros[indice] = copia
      siguienteId = calcularSiguienteId(registros)
      avisarCambio()
      return exponer(copia)
    },

    /** Restaura los datos iniciales (útil para pruebas). */
    reiniciar() {
      registros = copiarIniciales()
      siguienteId = calcularSiguienteId(registros)
      avisarCambio()
    },

    /** Avisa cada vez que los datos cambian. Devuelve la función para dejar de escuchar. */
    suscribir(/** @type {() => void} */ oyente) {
      oyentes.add(oyente)
      return () => {
        oyentes.delete(oyente)
      }
    },

    /** Número que sube con cada cambio (sirve para saber si hay datos nuevos). */
    version() {
      return version
    },
  }
}


//  Productos


const coleccionProductos = crearColeccion('productos', /** @type {Producto[]} */ ([]), {
  validar: (producto) => {
    exigirTexto(producto.nombre, 'nombre')
    exigirTexto(producto.descripcion, 'descripcion')
    if (!Object.hasOwn(CATEGORIAS, producto.categoria)) {
      throw new Error(`La categoría "${producto.categoria}" no existe.`)
    }
    if (!Number.isInteger(producto.precio) || producto.precio < 0) {
      throw new Error('El precio debe ser un número entero mayor o igual a 0 (en pesos).')
    }
  },
})

export const productos = {
  ...coleccionProductos,

  /** Productos de una categoría: 'consolas', 'accesorios', 'computadores', 'sillas', 'juegosMesa' o 'merch'. */
  porCategoria(/** @type {Categoria} */ categoria) {
    return coleccionProductos.leerTodos((p) => p.categoria === categoria)
  },

  /** Busca por nombre, sin distinguir mayúsculas ni tildes. Un texto vacío devuelve todo. */
  buscar(/** @type {string} */ texto) {
    const consulta = normalizar(texto).trim()
    if (consulta === '') return coleccionProductos.leerTodos()
    return coleccionProductos.leerTodos((p) => normalizar(p.nombre).includes(consulta))
  },

  /** Al eliminar un producto también sale del carro (integridad referencial). */
  eliminar(/** @type {number | string} */ id) {
    const eliminado = coleccionProductos.eliminar(id)
    if (eliminado) carro.quitarProducto(eliminado.id)
    return eliminado
  },
}


//  Eventos


export const eventos = crearColeccion('eventos', /** @type {Evento[]} */ ([]), {
  validar: (evento) => {
    exigirTexto(evento.nombre, 'nombre')
    exigirTexto(evento.descripcion, 'descripcion')
    exigirTexto(evento.lugar, 'lugar')
    const inicio = Date.parse(evento.fechaInicio)
    const fin = Date.parse(evento.fechaFin)
    if (Number.isNaN(inicio) || Number.isNaN(fin)) {
      throw new Error('Las fechas deben tener el formato AAAA-MM-DD.')
    }
    if (fin < inicio) {
      throw new Error('La fecha de término no puede ser anterior a la de inicio.')
    }
  },
})

/** Un evento está finalizado cuando su último día ya terminó. */
export const eventoFinalizado = (/** @type {Evento} */ evento, hoy = new Date()) =>
  new Date(`${evento.fechaFin}T23:59:59`) < hoy


//  Noticias


export const noticias = crearColeccion('noticias', /** @type {Noticia[]} */ ([]), {
  validar: (noticia) => {
    exigirTexto(noticia.titulo, 'titulo')
    exigirTexto(noticia.descripcion, 'descripcion')
  },
})


//  Carro de compras


const coleccionCarro = crearColeccion('carro', /** @type {ItemCarro[]} */ ([]), {
  validar: (item, otros) => {
    exigirCantidad(item.cantidad)
    if (!productos.leerPorId(item.productoId)) {
      throw new Error(`No existe un producto con id ${item.productoId}.`)
    }
    if (otros.some((otro) => otro.productoId === item.productoId)) {
      throw new Error('Ese producto ya está en el carro; actualiza su cantidad.')
    }
  },
})

// Si un producto ya no existe en el catálogo (por ejemplo, lo eliminó el administrador), su línea se omite.
const detalleCarro = () =>
  coleccionCarro.leerTodos().flatMap((item) => {
    const producto = productos.leerPorId(item.productoId)
    return producto ? [{ ...item, producto, subtotal: producto.precio * item.cantidad }] : []
  })

export const carro = {
  ...coleccionCarro,

  /** "Añadir al carro": agrega el producto o, si ya estaba, suma la cantidad. */
  agregar(/** @type {number | string} */ productoId, cantidad = 1) {
    exigirCantidad(cantidad)
    const id = Number(productoId)
    const [existente] = coleccionCarro.leerTodos((item) => item.productoId === id)
    return existente
      ? coleccionCarro.actualizar(existente.id, { cantidad: existente.cantidad + cantidad })
      : coleccionCarro.crear({ productoId: id, cantidad })
  },

  /** Fija la cantidad de un producto que ya está en el carro (null si no estaba). */
  cambiarCantidad(/** @type {number | string} */ productoId, /** @type {number} */ cantidad) {
    exigirCantidad(cantidad)
    const id = Number(productoId)
    const [existente] = coleccionCarro.leerTodos((item) => item.productoId === id)
    return existente ? coleccionCarro.actualizar(existente.id, { cantidad }) : null
  },

  /** Quita un producto del carro (por id de producto, no de item). */
  quitarProducto(/** @type {number | string} */ productoId) {
    const id = Number(productoId)
    const [existente] = coleccionCarro.leerTodos((item) => item.productoId === id)
    return existente ? coleccionCarro.eliminar(existente.id) : null
  },

  /** Items del carro con su producto y subtotal. */
  detalle: detalleCarro,

  /** Monto total del carro, en pesos. */
  total() {
    return detalleCarro().reduce((suma, item) => suma + item.subtotal, 0)
  },

  /** Cantidad total de unidades en el carro. */
  cantidadTotal() {
    return coleccionCarro.leerTodos().reduce((suma, item) => suma + item.cantidad, 0)
  },

  /** Deja el carro vacío. */
  vaciar() {
    coleccionCarro.reiniciar()
  },
}


//  Checkout


/**
 * Revisa los datos de entrega. Devuelve un objeto con un mensaje por cada campo
 * incorrecto ({} si todo está bien), para mostrarlo junto a cada campo del formulario.
 * @param {Partial<DatosEntrega>} entrega
 * @returns {Partial<Record<keyof DatosEntrega, string>>}
 */
export const validarEntrega = (entrega) => {
  /** @type {Partial<Record<keyof DatosEntrega, string>>} */
  const errores = {}
  const vacio = (/** @type {unknown} */ valor) => typeof valor !== 'string' || valor.trim() === ''
  const telefono = String(entrega.telefono ?? '').replace(/[\s().-]/g, '')

  if (vacio(entrega.nombre)) errores.nombre = 'Ingresa el nombre de quien recibe.'
  if (!REGEX_EMAIL.test(String(entrega.email ?? '').trim())) {
    errores.email = 'Ingresa un correo electrónico válido.'
  }
  if (!/^\+?\d{8,12}$/.test(telefono)) {
    errores.telefono = 'Ingresa un teléfono válido, por ejemplo +56 9 1234 5678.'
  }
  if (!REGIONES.includes(/** @type {string} */ (entrega.region))) errores.region = 'Selecciona la región.'
  if (vacio(entrega.comuna)) errores.comuna = 'Ingresa la comuna.'
  if (vacio(entrega.calle)) errores.calle = 'Ingresa la calle.'
  if (vacio(entrega.numero)) errores.numero = 'Ingresa el número.'
  return errores
}

//  Reinicio general


/** Vacía el catálogo y el carro (útil para pruebas). */
export const reiniciarBaseDeDatos = () => {
  productos.reiniciar()
  eventos.reiniciar()
  noticias.reiniciar()
  carro.reiniciar()
}
