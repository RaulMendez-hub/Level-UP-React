import {
  carro,
  eventos,
  noticias,
  productos,
  type Categoria,
  type Evento,
  type Noticia,
  type Producto,
} from "../js/BaseDeDatos"
import { resolverImagen } from "./imagenes"
import { eventosApi, noticiasApi, productosApi } from "./servicios"
import type { EventoApi, NoticiaApi, ProductoApi } from "./tipos"

export const aProductoLocal = (p: ProductoApi): Producto => ({
  id: p.id,
  categoria: p.categoria as Categoria,
  nombre: p.nombre,
  descripcion: p.descripcion,
  precio: p.precio,
  imagen: resolverImagen(p.imagen),
})

const aEventoLocal = (e: EventoApi): Evento => ({
  id: e.id,
  nombre: e.nombre,
  descripcion: e.descripcion,
  fechaInicio: e.fechaInicio,
  fechaFin: e.fechaFin,
  fechaTexto: e.fechaTexto ?? undefined,
  lugar: e.lugar,
  urlUbicacion: e.urlUbicacion ?? undefined,
  imagen: resolverImagen(e.imagen),
})

const aNoticiaLocal = (n: NoticiaApi): Noticia => ({
  id: n.id,
  titulo: n.titulo,
  descripcion: n.descripcion,
  imagen: resolverImagen(n.imagen),
})

/**
 * productos, eventos y noticias del backend.*/
export const cargarCatalogo = async () => {
  const [listaProductos, listaEventos, listaNoticias] = await Promise.all([
    productosApi.listar(),
    eventosApi.listar(),
    noticiasApi.listar(),
  ])
  productos.reemplazar(listaProductos.map(aProductoLocal))
  eventos.reemplazar(listaEventos.map(aEventoLocal))
  noticias.reemplazar(listaNoticias.map(aNoticiaLocal))

  // El carro solo puede tener productos que existan en el catálogo actual.
  for (const item of carro.leerTodos()) {
    if (!productos.leerPorId(item.productoId)) carro.quitarProducto(item.productoId)
  }
}
