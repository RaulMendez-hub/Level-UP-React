import { useRef, useState, type FormEvent } from "react"
import { aProductoLocal } from "../api/catalogo"
import { mensajeDeError } from "../api/http"
import { aReferenciaImagen } from "../api/imagenes"
import { productosApi } from "../api/servicios"
import { RequiereRol } from "../Components/shared/RequiereRol"
import { CATEGORIAS, formatearPrecio, productos, type Categoria } from "../js/BaseDeDatos"
import { useProductos } from "../js/useProductos"
import "../css/admin.css"

const CLAVES_CATEGORIA = Object.keys(CATEGORIAS) as Categoria[]

const FORMULARIO_VACIO = {
  nombre: "",
  categoria: "consolas" as Categoria,
  precio: "",
  descripcion: "",
  imagen: "",
}

/** Revisión rápida antes de llamar al backend (el backend vuelve a validar todo). */
const validarProducto = (datos: { nombre: string; descripcion: string; precio: number }) => {
  if (datos.nombre === "") return 'El campo "nombre" es obligatorio.'
  if (datos.descripcion === "") return 'El campo "descripcion" es obligatorio.'
  if (!Number.isInteger(datos.precio) || datos.precio < 0) {
    return "El precio debe ser un número entero mayor o igual a 0 (en pesos)."
  }
  return ""
}

const PanelAdmin = () => {
  const lista = useProductos()
  const [formulario, setFormulario] = useState(FORMULARIO_VACIO)
  const [editandoId, setEditandoId] = useState<number | null>(null)
  const [filtro, setFiltro] = useState<"todas" | Categoria>("todas")
  const [error, setError] = useState("")
  const [mensaje, setMensaje] = useState("")
  const [enviando, setEnviando] = useState(false)
  const campoNombre = useRef<HTMLInputElement>(null)

  const limpiarFormulario = () => {
    setFormulario(FORMULARIO_VACIO)
    setEditandoId(null)
  }

  const editar = (id: number) => {
    const producto = productos.leerPorId(id)
    if (!producto) return
    setFormulario({
      nombre: producto.nombre,
      categoria: producto.categoria,
      precio: String(producto.precio),
      descripcion: producto.descripcion,
      imagen: producto.imagen ?? "",
    })
    setEditandoId(id)
    setError("")
    setMensaje("")
    campoNombre.current?.focus()
  }

  const guardar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const datos = {
      nombre: formulario.nombre.trim(),
      categoria: formulario.categoria,
      descripcion: formulario.descripcion.trim(),
      precio: formulario.precio.trim() === "" ? NaN : Number(formulario.precio),
      // En el backend se guarda el nombre del archivo (ps5.webp), no la ruta que genera Vite.
      imagen: aReferenciaImagen(formulario.imagen.trim()),
    }

    const errorLocal = validarProducto(datos)
    if (errorLocal) {
      setError(errorLocal)
      setMensaje("")
      return
    }

    setEnviando(true)
    try {
      if (editandoId === null) {
        const creado = await productosApi.crear(datos) // CREATE  -> POST /api/v1/productos
        productos.guardarRemoto(aProductoLocal(creado))
        setMensaje(`Producto «${creado.nombre}» creado.`)
      } else {
        const actualizado = await productosApi.actualizar(editandoId, datos) // UPDATE -> PUT /api/v1/productos/{id}
        productos.guardarRemoto(aProductoLocal(actualizado))
        setMensaje(`Producto «${actualizado.nombre}» actualizado.`)
      }
      setError("")
      limpiarFormulario()
    } catch (e) {
      // El backend valida los datos y explica qué está mal
      setError(mensajeDeError(e, "No se pudo guardar el producto."))
      setMensaje("")
    } finally {
      setEnviando(false)
    }
  }

  const eliminar = async (id: number, nombre: string) => {
    if (!window.confirm(`¿Eliminar «${nombre}»? También saldrá de los carros.`)) return
    setEnviando(true)
    try {
      await productosApi.eliminar(id) // DELETE -> DELETE /api/v1/productos/{id}
      productos.eliminar(id)
      if (editandoId === id) limpiarFormulario()
      setError("")
      setMensaje(`Producto «${nombre}» eliminado.`)
    } catch (e) {
      setError(mensajeDeError(e, "No se pudo eliminar el producto."))
      setMensaje("")
    } finally {
      setEnviando(false)
    }
  }

  const visibles = filtro === "todas" ? lista : lista.filter((p) => p.categoria === filtro)

  return (
    <div className="admin">
      <div className="titulo1">
        <h1>PANEL DE ADMINISTRACIÓN</h1>
      </div>

      <form className="admin-formulario" noValidate onSubmit={guardar}>
        <h2>{editandoId === null ? "Nuevo producto" : `Editar producto n.º ${editandoId}`}</h2>
        <div className="row g-3">
          <div className="col-md-6">
            <label className="form-label" htmlFor="nombre">Nombre</label>
            <input
              className="form-control"
              id="nombre"
              onChange={(e) => setFormulario({ ...formulario, nombre: e.target.value })}
              ref={campoNombre}
              type="text"
              value={formulario.nombre}
            />
          </div>
          <div className="col-md-3">
            <label className="form-label" htmlFor="categoria">Categoría</label>
            <select
              className="form-select"
              id="categoria"
              onChange={(e) =>
                setFormulario({ ...formulario, categoria: e.target.value as Categoria })
              }
              value={formulario.categoria}
            >
              {CLAVES_CATEGORIA.map((clave) => (
                <option key={clave} value={clave}>{CATEGORIAS[clave]}</option>
              ))}
            </select>
          </div>
          <div className="col-md-3">
            <label className="form-label" htmlFor="precio">Precio (CLP)</label>
            <input
              className="form-control"
              id="precio"
              min="0"
              onChange={(e) => setFormulario({ ...formulario, precio: e.target.value })}
              step="1"
              type="number"
              value={formulario.precio}
            />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor="descripcion">Descripción</label>
            <textarea
              className="form-control"
              id="descripcion"
              onChange={(e) => setFormulario({ ...formulario, descripcion: e.target.value })}
              rows={3}
              value={formulario.descripcion}
            />
          </div>
          <div className="col-12">
            <label className="form-label" htmlFor="imagen">Imagen (ruta o URL, opcional)</label>
            <input
              className="form-control"
              id="imagen"
              onChange={(e) => setFormulario({ ...formulario, imagen: e.target.value })}
              type="text"
              value={formulario.imagen}
            />
          </div>
        </div>

        {error && <p className="admin-error" role="alert">{error}</p>}
        {mensaje && <p className="admin-exito" role="status">{mensaje}</p>}

        <div className="admin-botones">
          <button className="btn btn-primary" disabled={enviando} type="submit">
            {editandoId === null ? "Crear producto" : "Guardar cambios"}
          </button>
          {editandoId !== null && (
            <button className="btn btn-outline-light" onClick={limpiarFormulario} type="button">
              Cancelar edición
            </button>
          )}
        </div>
      </form>

      <div className="admin-barra">
        <p className="admin-contador">
          Mostrando {visibles.length} de {lista.length} productos
        </p>
        <div className="admin-filtro">
          <label htmlFor="filtro">Filtrar por categoría</label>
          <select
            className="form-select form-select-sm"
            id="filtro"
            onChange={(e) => setFiltro(e.target.value as "todas" | Categoria)}
            value={filtro}
          >
            <option value="todas">Todas</option>
            {CLAVES_CATEGORIA.map((clave) => (
              <option key={clave} value={clave}>{CATEGORIAS[clave]}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="admin-tabla">
        <table className="table table-dark table-striped align-middle">
          <thead>
            <tr>
              <th>Imagen</th>
              <th>Nombre</th>
              <th>Categoría</th>
              <th>Precio</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {visibles.length === 0 && (
              <tr>
                <td colSpan={5}>No hay productos en esta categoría.</td>
              </tr>
            )}
            {visibles.map((producto) => (
              <tr key={producto.id}>
                <td><img alt="" className="admin-miniatura" src={producto.imagen} /></td>
                <td>{producto.nombre}</td>
                <td>{CATEGORIAS[producto.categoria]}</td>
                <td>{formatearPrecio(producto.precio)}</td>
                <td>
                  <div className="admin-acciones">
                    <button
                      aria-label={`Editar ${producto.nombre}`}
                      className="btn btn-outline-light btn-sm"
                      onClick={() => editar(producto.id)}
                    >
                      Editar
                    </button>
                    <button
                      aria-label={`Eliminar ${producto.nombre}`}
                      className="btn btn-danger btn-sm"
                      disabled={enviando}
                      onClick={() => eliminar(producto.id, producto.nombre)}
                    >
                      Eliminar
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

/** Solo el administrador puede entrar (el backend también lo exige en cada llamada). */
export const Admin = () => (
  <RequiereRol roles={["administrador"]}>
    <PanelAdmin />
  </RequiereRol>
)
