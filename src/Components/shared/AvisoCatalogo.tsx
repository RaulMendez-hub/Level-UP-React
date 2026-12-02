import { useEffect, useState } from "react"
import { cargarCatalogo } from "../../api/catalogo"
import { mensajeDeError } from "../../api/http"

/**
 * Descarga el catálogo (productos, eventos y noticias) del backend cuando se abre la aplicación.
 * Si el servidor no responde, no hay productos que mostrar y se avisa con un mensaje claro.
 */
export const AvisoCatalogo = () => {
  const [error, setError] = useState("")

  useEffect(() => {
    let activo = true
    cargarCatalogo().catch((e) => {
      if (activo) setError(mensajeDeError(e, "No se pudo cargar el catálogo."))
    })
    return () => {
      activo = false
    }
  }, [])

  if (!error) return null
  return (
    <p className="catalogo-aviso" role="status">
      {error} Revisa que el backend esté en ejecución y recarga la página.
    </p>
  )
}
