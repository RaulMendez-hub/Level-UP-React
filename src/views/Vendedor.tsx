import { useEffect, useState } from "react"
import { aProductoLocal } from "../api/catalogo"
import { mensajeDeError } from "../api/http"
import { productosApi } from "../api/servicios"
import { RequiereRol } from "../Components/shared/RequiereRol"
import { CATEGORIAS, formatearPrecio, productos, type Producto } from "../js/BaseDeDatos"
import { useProductos } from "../js/useProductos"
import "../css/admin.css"

/** Vista del vendedor: solo consulta (lista de productos y su detalle). No hay botones de crear, editar ni eliminar. */
const ListaProductos = () => {
  const lista = useProductos()
  const [detalle, setDetalle] = useState<Producto | null>(null)
  const [error, setError] = useState("")

  // Al entrar se refresca la lista desde el backend (GET /api/v1/productos).
  useEffect(() => {
    let activo = true
    productosApi
      .listar()
      .then((datos) => {
        if (activo) productos.reemplazar(datos.map(aProductoLocal))
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se pudo cargar la lista de productos."))
      })
    return () => {
      activo = false
    }
  }, [])

  const verDetalle = async (id: number) => {
    try {
      const producto = await productosApi.obtener(id) // GET /api/v1/productos/{id}
      setDetalle(aProductoLocal(producto))
      setError("")
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo cargar el detalle."))
    }
  }

  return (
    <div className="admin">
      <div className="titulo1">
        <h1>PRODUCTOS</h1>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}

      {detalle && (
        <section aria-label="Detalle del producto" className="admin-formulario">
          <h2>{detalle.nombre}</h2>
          <div className="admin-detalle">
            {detalle.imagen && <img alt="" className="admin-miniatura admin-miniatura-grande" src={detalle.imagen} />}
            <dl>
              <dt>Categoría</dt>
              <dd>{CATEGORIAS[detalle.categoria]}</dd>
              <dt>Precio</dt>
              <dd>{formatearPrecio(detalle.precio)}</dd>
              <dt>Descripción</dt>
              <dd>{detalle.descripcion}</dd>
            </dl>
          </div>
          <div className="admin-botones">
            <button className="btn btn-outline-light" onClick={() => setDetalle(null)} type="button">
              Cerrar detalle
            </button>
          </div>
        </section>
      )}

      <p className="admin-contador">{lista.length} productos</p>
      <div className="admin-tabla">
        <table className="table table-dark table-striped align-middle">
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {lista.map((producto) => (
              <tr key={producto.id}>
                <td><img alt="" className="admin-miniatura" src={producto.imagen} /></td>
                <td>{producto.nombre}</td>
                <td>{CATEGORIAS[producto.categoria]}</td>
                <td>{formatearPrecio(producto.precio)}</td>
                <td>
                  <button
                    aria-label={`Ver detalle de ${producto.nombre}`}
                    className="btn btn-outline-light btn-sm"
                    onClick={() => verDetalle(producto.id)}
                  >
                    Ver detalle
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

export const Vendedor = () => (
  <RequiereRol roles={["vendedor", "administrador"]}>
    <ListaProductos />
  </RequiereRol>
)
