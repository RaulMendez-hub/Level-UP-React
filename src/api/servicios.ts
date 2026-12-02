import type { Usuario } from "../js/BaseDeDatos"
import { solicitar } from "./http"
import type {
  AuthRespuesta,
  DatosRegistro,
  EstadoPedido,
  EventoApi,
  NoticiaApi,
  PedidoApi,
  PedidoNuevo,
  ProductoApi,
  ProductoDatos,
} from "./tipos"


export const authApi = {
  login: (email: string, password: string) =>
    solicitar<AuthRespuesta>("/auth/login", { metodo: "POST", cuerpo: { email, password }, autenticado: false }),

  registro: (datos: DatosRegistro) =>
    solicitar<AuthRespuesta>("/auth/registro", { metodo: "POST", cuerpo: datos, autenticado: false }),

  /** Usuario dueño del token actual. */
  yo: () => solicitar<Usuario>("/auth/me"),
}

export const productosApi = {
  listar: (filtros: { categoria?: string; q?: string } = {}) => {
    const parametros = new URLSearchParams()
    if (filtros.categoria) parametros.set("categoria", filtros.categoria)
    if (filtros.q) parametros.set("q", filtros.q)
    const consulta = parametros.toString()
    return solicitar<ProductoApi[]>(`/productos${consulta ? `?${consulta}` : ""}`)
  },
  obtener: (id: number) => solicitar<ProductoApi>(`/productos/${id}`),
  crear: (datos: ProductoDatos) => solicitar<ProductoApi>("/productos", { metodo: "POST", cuerpo: datos }),
  actualizar: (id: number, datos: ProductoDatos) =>
    solicitar<ProductoApi>(`/productos/${id}`, { metodo: "PUT", cuerpo: datos }),
  eliminar: (id: number) => solicitar<void>(`/productos/${id}`, { metodo: "DELETE" }),
}

export const eventosApi = {
  listar: () => solicitar<EventoApi[]>("/eventos"),
}

export const noticiasApi = {
  listar: () => solicitar<NoticiaApi[]>("/noticias"),
}

export const pedidosApi = {
  /** Checkout, calcula precios, descuento y total. */
  crear: (pedido: PedidoNuevo) => solicitar<PedidoApi>("/pedidos", { metodo: "POST", cuerpo: pedido }),
  misPedidos: () => solicitar<PedidoApi[]>("/pedidos/mis-pedidos"),
  /** Solo administrador y vendedor. */
  todos: () => solicitar<PedidoApi[]>("/pedidos"),
  obtener: (id: number) => solicitar<PedidoApi>(`/pedidos/${id}`),
  /** Solo administrador. */
  cambiarEstado: (id: number, estado: EstadoPedido) =>
    solicitar<PedidoApi>(`/pedidos/${id}/estado`, { metodo: "PATCH", cuerpo: { estado } }),
}

export const usuariosApi = {
  actualizarPerfil: (datos: { nombre: string; email: string }) =>
    solicitar<Usuario>("/usuarios/me", { metodo: "PUT", cuerpo: datos }),
  cambiarPassword: (actual: string, nueva: string) =>
    solicitar<void>("/usuarios/me/password", { metodo: "PUT", cuerpo: { actual, nueva } }),
}
