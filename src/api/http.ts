import { cerrarSesion, obtenerToken } from "../js/sesion"

/**
 *  http://localhost:8080.
 */
const BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? "").replace(/\/$/, "")
export const API_V1 = `${BASE}/api/v1`

/** Error de una llamada a la API */
export class ErrorApi extends Error {
  readonly estado: number
  readonly errores: Record<string, string>

  constructor(mensaje: string, estado: number, errores: Record<string, string> = {}) {
    super(mensaje)
    this.name = "ErrorApi"
    this.estado = estado
    this.errores = errores
  }
}

/** Mensaje para cualquier error. */
export const mensajeDeError = (error: unknown, porDefecto = "Ocurrió un error inesperado.") => {
  if (error instanceof ErrorApi) {
    const detalles = Object.values(error.errores)
    return detalles.length > 0 ? detalles.join(" ") : error.message
  }
  return error instanceof Error ? error.message : porDefecto
}

type Metodo = "GET" | "POST" | "PUT" | "PATCH" | "DELETE"

type Opciones = {
  metodo?: Metodo
  cuerpo?: unknown
  /** false para rutas que no deben llevar el token (login y registro). */
  autenticado?: boolean
}

/** Llamada fetch a la API: agrega el JSON y el token JWT, y convierte los errores en ErrorApi. */
export const solicitar = async <T>(
  ruta: string,
  { metodo = "GET", cuerpo, autenticado = true }: Opciones = {},
): Promise<T> => {
  const cabeceras: Record<string, string> = { Accept: "application/json" }
  if (cuerpo !== undefined) cabeceras["Content-Type"] = "application/json"
  const token = autenticado ? obtenerToken() : null
  if (token) cabeceras.Authorization = `Bearer ${token}`

  let respuesta: Response
  try {
    respuesta = await fetch(`${API_V1}${ruta}`, {
      method: metodo,
      headers: cabeceras,
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo),
    })
  } catch {
    throw new ErrorApi("No se pudo conectar con el servidor. Revisa que el backend esté en ejecución.", 0)
  }

  if (respuesta.status === 204) return undefined as T

  const texto = await respuesta.text()
  let datos: unknown = null
  if (texto) {
    try {
      datos = JSON.parse(texto)
    } catch {
      datos = null
    }
  }

  if (!respuesta.ok) {
    // Token vencido o inválido: se cierra la sesión para que la pantalla pida iniciar sesión de nuevo.
    if (respuesta.status === 401 && token) cerrarSesion()
    const detalle = (datos ?? {}) as { message?: string; errores?: Record<string, string> }
    throw new ErrorApi(detalle.message ?? `Error ${respuesta.status} del servidor.`, respuesta.status, detalle.errores)
  }
  return datos as T
}
