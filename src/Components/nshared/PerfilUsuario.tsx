import { useEffect, useState, type FormEvent } from "react"
import { Link, useNavigate } from "react-router-dom"
import { mensajeDeError } from "../../api/http"
import { pedidosApi, usuariosApi } from "../../api/servicios"
import type { PedidoApi } from "../../api/tipos"
import { ROLES, formatearPrecio } from "../../js/BaseDeDatos.js"
import { capitalizar, formatearDireccion, formatearFecha } from "../../js/formato"
import { actualizarUsuarioSesion, cerrarSesion, useSesion } from "../../js/sesion"
import "../../css/perfil-cliente.css"

export const PerfilUsuario = () => {
  const navigate = useNavigate()
  const sesion = useSesion()

  const [nombre, setNombre] = useState(sesion?.nombre ?? "")
  const [email, setEmail] = useState(sesion?.email ?? "")
  const [errorDatos, setErrorDatos] = useState("")
  const [exitoDatos, setExitoDatos] = useState("")

  const [actual, setActual] = useState("")
  const [nueva, setNueva] = useState("")
  const [repetida, setRepetida] = useState("")
  const [errorClave, setErrorClave] = useState("")
  const [exitoClave, setExitoClave] = useState("")
  const [misPedidos, setMisPedidos] = useState<PedidoApi[]>([])
  const [errorPedidos, setErrorPedidos] = useState("")

  const sesionId = sesion?.id
  const esVendedor = sesion?.rol === "vendedor"
  useEffect(() => {
    // El vendedor no compra, así que no tiene "mis pedidos" (ve todos en la pantalla Pedidos).
    if (sesionId === undefined || esVendedor) return
    let activo = true
    pedidosApi
      .misPedidos() // GET /api/v1/pedidos/mis-pedidos
      .then((lista) => {
        if (activo) setMisPedidos(lista)
      })
      .catch((e) => {
        if (activo) setErrorPedidos(mensajeDeError(e, "No se pudieron cargar tus pedidos."))
      })
    return () => {
      activo = false
    }
  }, [sesionId, esVendedor])

  if (!sesion) {
    return (
      <div className="profile-wrapper">
        <div className="profile-card empty-card">
          <div aria-hidden="true" className="empty-icon">🎮</div>
          <h1 className="profile-title">Inicia sesión para ver tu perfil</h1>
          <p className="subtitle">Aquí verás tus datos y el historial de tus pedidos.</p>
          <Link className="btn btn-gamer mt-4 px-4" to="/iniciarSesion">Iniciar sesión</Link>
        </div>
      </div>
    )
  }

  const totalComprado = misPedidos.reduce((suma, pedido) => suma + pedido.total, 0)

  const guardarDatos = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setExitoDatos("")
    try {
      // PUT /api/v1/usuarios/me
      const actualizado = await usuariosApi.actualizarPerfil({ nombre: nombre.trim(), email: email.trim() })
      actualizarUsuarioSesion(actualizado)
      setErrorDatos("")
      setExitoDatos("Datos actualizados.")
    } catch (e) {
      setErrorDatos(mensajeDeError(e, "No se pudieron guardar los datos."))
    }
  }

  const cambiarClave = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    setExitoClave("")
    if (nueva !== repetida) {
      setErrorClave("Las contraseñas nuevas no coinciden.")
      return
    }
    try {
      // PUT /api/v1/usuarios/me/password: el servidor comprueba que la contraseña actual sea correcta.
      await usuariosApi.cambiarPassword(actual, nueva)
      setErrorClave("")
      setExitoClave("Contraseña actualizada.")
      setActual("")
      setNueva("")
      setRepetida("")
    } catch (e) {
      setErrorClave(mensajeDeError(e, "No se pudo cambiar la contraseña."))
    }
  }

  const salir = () => {
    cerrarSesion()
    navigate("/iniciarSesion")
  }

  return (
    <div className="profile-wrapper">
      <div className="profile-card">
        <div className="profile-header">
          <h1 className="profile-title">Mi <span>perfil</span></h1>
          <p className="subtitle">Administra tus datos y revisa tus pedidos.</p>
        </div>

        <div className="profile-body">
          <div className="stats-box">
            {!esVendedor && (
              <>
                <div>
                  <span className="etiqueta">Pedidos realizados</span>
                  <span className="points-number" data-testid="total-pedidos">{misPedidos.length}</span>
                </div>
                <div>
                  <span className="etiqueta">Total comprado</span>
                  <span className="points-number" data-testid="total-comprado">{formatearPrecio(totalComprado)}</span>
                </div>
              </>
            )}
            <span className="badge-discount">{ROLES[sesion.rol]}</span>
          </div>

          <h2 className="section-title">Datos personales</h2>
          <form noValidate onSubmit={guardarDatos}>
            <div className="row g-3">
              <div className="col-md-6">
                <label className="form-label" htmlFor="perfil-nombre">Nombre</label>
                <input className="form-control" id="perfil-nombre" onChange={(e) => setNombre(e.target.value)} type="text" value={nombre} />
              </div>
              <div className="col-md-6">
                <label className="form-label" htmlFor="perfil-email">Correo electrónico</label>
                <input autoComplete="email" className="form-control" id="perfil-email" inputMode="email" onChange={(e) => setEmail(e.target.value)} type="text" value={email} />
              </div>
            </div>
            {errorDatos && <p className="error-msg" role="alert">{errorDatos}</p>}
            {exitoDatos && <p className="exito-msg" role="status">{exitoDatos}</p>}
            <button className="btn btn-gamer mt-3 px-4" type="submit">Guardar cambios</button>
          </form>

          <div className="divider" />

          <h2 className="section-title">Cambiar contraseña</h2>
          <form noValidate onSubmit={cambiarClave}>
            <div className="row g-3">
              <div className="col-md-4">
                <label className="form-label" htmlFor="clave-actual">Contraseña actual</label>
                <input autoComplete="current-password" className="form-control" id="clave-actual" onChange={(e) => setActual(e.target.value)} type="password" value={actual} />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="clave-nueva">Nueva contraseña</label>
                <input autoComplete="new-password" className="form-control" id="clave-nueva" onChange={(e) => setNueva(e.target.value)} type="password" value={nueva} />
              </div>
              <div className="col-md-4">
                <label className="form-label" htmlFor="clave-repetida">Repite la nueva contraseña</label>
                <input autoComplete="new-password" className="form-control" id="clave-repetida" onChange={(e) => setRepetida(e.target.value)} type="password" value={repetida} />
              </div>
            </div>
            {errorClave && <p className="error-msg" role="alert">{errorClave}</p>}
            {exitoClave && <p className="exito-msg" role="status">{exitoClave}</p>}
            <button className="btn btn-gamer mt-3 px-4" type="submit">Actualizar contraseña</button>
          </form>

          <div className="divider" />

          {!esVendedor && <h2 className="section-title">Mis pedidos</h2>}
          {esVendedor ? (
            <p className="hint">
              Como vendedor puedes revisar los pedidos de la tienda en <Link to="/pedidos">Pedidos</Link>.
            </p>
          ) : errorPedidos ? (
            <p className="error-msg" role="alert">{errorPedidos}</p>
          ) : misPedidos.length === 0 ? (
            <p className="hint">
              Aún no tienes pedidos. <Link to="/consolas">Ver productos</Link>
            </p>
          ) : (
            misPedidos.map((pedido) => (
              <article className="pedido" key={pedido.id}>
                <div className="pedido-cabecera">
                  <strong>Pedido n.º {pedido.id}</strong>
                  <span>{formatearFecha(pedido.fecha)}</span>
                  <span className="badge-discount">
                    {capitalizar(pedido.estado)}
                  </span>
                  <strong>{formatearPrecio(pedido.total)}</strong>
                </div>
                <ul>
                  {pedido.items.map((item) => (
                    <li key={item.productoId}>
                      {item.nombre} × {item.cantidad} — {formatearPrecio(item.subtotal)}
                    </li>
                  ))}
                </ul>
                <p className="hint">Enviado a {formatearDireccion(pedido.entrega)}</p>
              </article>
            ))
          )}

          <div className="divider" />

          <button className="btn btn-logout px-4" onClick={salir} type="button">Cerrar sesión</button>
        </div>
      </div>
    </div>
  )
}
