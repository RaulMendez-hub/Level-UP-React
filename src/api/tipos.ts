import type { Usuario } from "../js/BaseDeDatos"

// Que entrega y recibe la API

export type EstadoPedido = "recibido" | "preparando" | "enviado" | "entregado" | "cancelado"

/** Mismas transiciones que valida el backend; el frontend solo las usa para ofrecer opciones. */
export const TRANSICIONES: Record<EstadoPedido, EstadoPedido[]> = {
  recibido: ["preparando", "cancelado"],
  preparando: ["enviado", "cancelado"],
  enviado: ["entregado"],
  entregado: [],
  cancelado: [],
}

export type AuthRespuesta = {
  token: string
  tipo: string
  expiraEnSegundos: number
  usuario: Usuario
}

export type DatosRegistro = {
  run: string
  nombre: string
  apellidos: string
  fechaNacimiento: string
  email: string
  password: string
  region: string
  comuna: string
  direccion: string
}

export type ProductoApi = {
  id: number
  categoria: string
  nombre: string
  descripcion: string
  precio: number
  imagen: string | null
}

export type ProductoDatos = {
  nombre: string
  descripcion: string
  precio: number
  categoria: string
  imagen?: string
}

export type EventoApi = {
  id: number
  nombre: string
  descripcion: string
  fechaInicio: string
  fechaFin: string
  fechaTexto: string | null
  lugar: string
  urlUbicacion: string | null
  imagen: string | null
}

export type NoticiaApi = {
  id: number
  titulo: string
  descripcion: string
  imagen: string | null
}

export type DatosEntregaApi = {
  nombre: string
  email: string
  telefono: string
  region: string
  comuna: string
  calle: string
  numero: string
  departamento?: string | null
  referencias?: string | null
}

export type ItemPedidoApi = {
  productoId: number
  nombre: string
  precio: number
  cantidad: number
  subtotal: number
}

export type PedidoApi = {
  id: number
  usuarioId: number
  usuarioEmail: string
  fecha: string
  estado: EstadoPedido
  items: ItemPedidoApi[]
  subtotal: number
  descuento: number
  total: number
  entrega: DatosEntregaApi
}

export type PedidoNuevo = {
  items: { productoId: number; cantidad: number }[]
  entrega: DatosEntregaApi
}
