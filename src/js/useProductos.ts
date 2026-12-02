import { useSyncExternalStore } from "react"
import { productos, type Categoria } from "./BaseDeDatos"


/** Todos los productos; la pantalla se actualiza sola cuando llega el catálogo del backend o cambia algo. */
export const useProductos = () => {
  useSyncExternalStore(productos.suscribir, productos.version)
  return productos.leerTodos()
}

/** Productos de una categoría ("consolas", "sillas"...), con la misma actualización automática. */
export const useProductosPorCategoria = (categoria: Categoria) => {
  useSyncExternalStore(productos.suscribir, productos.version)
  return productos.porCategoria(categoria)
}
