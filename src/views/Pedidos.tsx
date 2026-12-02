import { useEffect, useState } from "react"
import { mensajeDeError } from "../api/http"
import { pedidosApi } from "../api/servicios"
import { TRANSICIONES, type EstadoPedido, type PedidoApi } from "../api/tipos"
import { RequiereRol } from "../Components/shared/RequiereRol"
import { formatearPrecio } from "../js/BaseDeDatos"
import { capitalizar, formatearDireccion, formatearFecha } from "../js/formato"
import { useSesion } from "../js/sesion"
import "../css/admin.css"

/**
 * Lista y detalle de pedidos. El vendedor solo puede consultar; el administrador además cambia el estado
 * (el backend rechaza el cambio si el usuario no es administrador).
 */
const ListaPedidos = () => {
  const sesion = useSesion()
  const puedeCambiarEstado = sesion?.rol === "administrador"
  const [lista, setLista] = useState<PedidoApi[]>([])
  const [detalle, setDetalle] = useState<PedidoApi | null>(null)
  const [error, setError] = useState("")
  const [mensaje, setMensaje] = useState("")
  const [cargando, setCargando] = useState(true)

  useEffect(() => {
    let activo = true
    pedidosApi
      .todos() // GET /api/v1/pedidos (administrador y vendedor)
      .then((datos) => {
        if (activo) setLista(datos)
      })
      .catch((e) => {
        if (activo) setError(mensajeDeError(e, "No se pudieron cargar los pedidos."))
      })
      .finally(() => {
        if (activo) setCargando(false)
      })
    return () => {
      activo = false
    }
  }, [])

  const verDetalle = async (id: number) => {
    try {
      setDetalle(await pedidosApi.obtener(id)) // GET /api/v1/pedidos/{id}
      setError("")
      setMensaje("")
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo cargar el detalle del pedido."))
    }
  }

  const cambiarEstado = async (pedido: PedidoApi, estado: EstadoPedido) => {
    try {
      const actualizado = await pedidosApi.cambiarEstado(pedido.id, estado) // PATCH /api/v1/pedidos/{id}/estado
      setLista((actual) => actual.map((p) => (p.id === actualizado.id ? actualizado : p)))
      setDetalle(actualizado)
      setError("")
      setMensaje(`El pedido n.º ${actualizado.id} ahora está ${actualizado.estado}.`)
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo cambiar el estado."))
      setMensaje("")
    }
  }

  return (
    <div className="admin">
      <div className="titulo1">
        <h1>PEDIDOS</h1>
      </div>

      {error && <p className="admin-error" role="alert">{error}</p>}
      {mensaje && <p className="admin-exito" role="status">{mensaje}</p>}

      {detalle && (
        <section aria-label="Detalle del pedido" className="admin-formulario">
          <h2>Pedido n.º {detalle.id}</h2>
          <p>
            {formatearFecha(detalle.fecha)} · {capitalizar(detalle.estado)} · Cliente: {detalle.usuarioEmail}
          </p>
          <ul className="admin-lineas">
            {detalle.items.map((item) => (
              <li key={item.productoId}>
                {item.nombre} × {item.cantidad} — {formatearPrecio(item.subtotal)}
              </li>
            ))}
          </ul>
          <p>Subtotal: {formatearPrecio(detalle.subtotal)}</p>
          {detalle.descuento > 0 && <p>Descuento: −{formatearPrecio(detalle.descuento)}</p>}
          <p><strong>Total: {formatearPrecio(detalle.total)}</strong></p>
          <p>
            Entrega para {detalle.entrega.nombre} ({detalle.entrega.telefono}): {formatearDireccion(detalle.entrega)}
          </p>
          {detalle.entrega.referencias && <p>Referencias: {detalle.entrega.referencias}</p>}

          <div className="admin-botones">
            {puedeCambiarEstado &&
              TRANSICIONES[detalle.estado].map((estado) => (
                <button className="btn btn-primary" key={estado} onClick={() => cambiarEstado(detalle, estado)} type="button">
                  Marcar como {estado}
                </button>
              ))}
            <button className="btn btn-outline-light" onClick={() => setDetalle(null)} type="button">
              Cerrar detalle
            </button>
          </div>
        </section>
      )}

      <p className="admin-contador">{cargando ? "Cargando pedidos…" : `${lista.length} pedidos`}</p>
      <div className="admin-tabla">
        <table className="table table-dark table-striped align-middle">
          <thead>
            <tr>
              <th>N.º</th>
              <th>Fecha</th>
              <th>Cliente</th>
              <th>Estado</th>
              <th>Total</th>
              <th>Detalle</th>
            </tr>
          </thead>
          <tbody>
            {!cargando && lista.length === 0 && (
              <tr>
                <td colSpan={6}>Todavía no hay pedidos.</td>
              </tr>
            )}
            {lista.map((pedido) => (
              <tr key={pedido.id}>
                <td>{pedido.id}</td>
                <td>{formatearFecha(pedido.fecha)}</td>
                <td>{pedido.usuarioEmail}</td>
                <td>{capitalizar(pedido.estado)}</td>
                <td>{formatearPrecio(pedido.total)}</td>
                <td>
                  <button
                    aria-label={`Ver detalle del pedido ${pedido.id}`}
                    className="btn btn-outline-light btn-sm"
                    onClick={() => verDetalle(pedido.id)}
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

export const Pedidos = () => (
  <RequiereRol roles={["administrador", "vendedor"]}>
    <ListaPedidos />
  </RequiereRol>
)
