import { useSyncExternalStore } from "react"
import type { Usuario } from "./BaseDeDatos"

// La sesión guarda el usuario y el token JWT que entrega el backend.
// "Recordarme" => localStorage (sigue al cerrar el navegador); si no => sessionStorage (solo esta pestaña).
const CLAVE_USUARIO = "usuarioActual"
const CLAVE_TOKEN = "tokenActual"

// Aviso de cambios: permite que el menú y las pantallas se actualicen solos al entrar o salir.
const oyentes = new Set<() => void>()
let version = 0
const avisarCambio = () => {
  version += 1
  oyentes.forEach((oyente) => oyente())
}

const leer = (clave: string) => localStorage.getItem(clave) ?? sessionStorage.getItem(clave)

const borrar = () => {
  for (const clave of [CLAVE_USUARIO, CLAVE_TOKEN]) {
    localStorage.removeItem(clave)
    sessionStorage.removeItem(clave)
  }
}

export const guardarSesion = (usuario: Usuario, recordar: boolean, token?: string) => {
  borrar()
  const almacen = recordar ? localStorage : sessionStorage
  const { id, nombre, email, rol } = usuario
  almacen.setItem(CLAVE_USUARIO, JSON.stringify({ id, nombre, email, rol }))
  if (token) almacen.setItem(CLAVE_TOKEN, token)
  avisarCambio()
}

export const obtenerSesion = (): Usuario | null => {
  const texto = leer(CLAVE_USUARIO)
  if (texto === null) return null
  try {
    const dato: unknown = JSON.parse(texto)
    if (dato !== null && typeof dato === "object" && "id" in dato && "rol" in dato) {
      return dato as Usuario
    }
  } catch {
    // formato antiguo o dañado: se trata como "sin sesión"
  }
  return null
}

/** Token JWT para el header Authorization de las llamadas al backend (null si no hay sesión). */
export const obtenerToken = () => leer(CLAVE_TOKEN)

/** Actualiza los datos del usuario guardados (por ejemplo, tras editar el perfil) sin tocar el token. */
export const actualizarUsuarioSesion = (usuario: Usuario) => {
  const almacen = localStorage.getItem(CLAVE_USUARIO) !== null ? localStorage : sessionStorage
  const { id, nombre, email, rol } = usuario
  almacen.setItem(CLAVE_USUARIO, JSON.stringify({ id, nombre, email, rol }))
  avisarCambio()
}

export const cerrarSesion = () => {
  borrar()
  avisarCambio()
}

const suscribirSesion = (oyente: () => void) => {
  oyentes.add(oyente)
  return () => {
    oyentes.delete(oyente)
  }
}

/** Usuario de la sesión actual; el componente se vuelve a dibujar cuando alguien entra o sale. */
export const useSesion = (): Usuario | null => {
  useSyncExternalStore(suscribirSesion, () => version)
  return obtenerSesion()
}
