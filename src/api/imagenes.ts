
//archivos de src/image.

const archivos = import.meta.glob<string>("../image/*", { eager: true, import: "default" })

const urlPorNombre = new Map<string, string>()
const nombrePorUrl = new Map<string, string>()
for (const [ruta, url] of Object.entries(archivos)) {
  const nombre = ruta.split("/").pop() ?? ruta
  urlPorNombre.set(nombre, url)
  nombrePorUrl.set(url, nombre)
}

/** "ps5.webp" -> ruta de la imagen. Las URL completas se dejan igual. */
export const resolverImagen = (valor?: string | null): string | undefined => {
  if (!valor) return undefined
  if (/^(https?:|data:|\/)/.test(valor)) return valor
  return urlPorNombre.get(valor) ?? valor
}

/** Operación inversa: la ruta de una imagen del proyecto vuelve a ser su nombre de archivo (lo que guarda el backend). */
export const aReferenciaImagen = (valor?: string | null): string | undefined => {
  if (!valor) return undefined
  return nombrePorUrl.get(valor) ?? valor
}
