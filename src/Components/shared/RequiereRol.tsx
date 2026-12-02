import type { ReactNode } from "react"
import { Link, Navigate } from "react-router-dom"
import type { Rol } from "../../js/BaseDeDatos"
import { useSesion } from "../../js/sesion"

type Props = {
  /** Roles que pueden ver el contenido. */
  roles: Rol[]
  children: ReactNode
}

/**
 * Protege una pantalla según el rol del usuario: sin sesión lleva a iniciar sesión y con un rol
 * no permitido muestra "Acceso restringido". (El backend vuelve a comprobar el rol en cada llamada;
 * esto solo evita mostrar pantallas que no corresponden.)
 */
export const RequiereRol = ({ roles, children }: Props) => {
  const sesion = useSesion()

  if (!sesion) {
    return <Navigate to="/iniciarSesion" replace />
  }

  if (!roles.includes(sesion.rol)) {
    return (
      <div className="acceso-restringido">
        <h1>Acceso restringido</h1>
        <p>Tu cuenta no tiene permisos para ver esta sección.</p>
        <Link className="btn btn-primary" to="/">
          Volver al inicio
        </Link>
      </div>
    )
  }

  return <>{children}</>
}
