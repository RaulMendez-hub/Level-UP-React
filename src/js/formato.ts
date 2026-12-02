import type { DatosEntregaApi } from "../api/tipos"

export const formatearFecha = (iso: string) =>
  new Date(iso).toLocaleDateString("es-CL", { day: "numeric", month: "long", year: "numeric" })

export const formatearDireccion = ({ calle, numero, departamento, comuna, region }: DatosEntregaApi) =>
  [`${calle} ${numero}`, departamento, comuna, region].filter(Boolean).join(", ")

export const capitalizar = (texto: string) => texto.charAt(0).toUpperCase() + texto.slice(1)
