import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../api/http'
import { productosApi } from '../api/servicios'
import type { ProductoApi } from '../api/tipos'
import { carro, productos } from '../js/BaseDeDatos'
import { cerrarSesion, guardarSesion } from '../js/sesion'
import { Admin } from '../views/Admin'
import { USUARIOS_PRUEBA } from './datosPrueba'

// Las pruebas no llaman al backend real: se simula la capa de API (el contrato se prueba en http.test.ts).
vi.mock('../api/servicios')

const productoApi = (datos: Partial<ProductoApi>): ProductoApi => ({
  id: 100,
  categoria: 'accesorios',
  nombre: 'Control DualSense',
  descripcion: 'Control inalámbrico para PS5.',
  precio: 69990,
  imagen: null,
  ...datos,
})

const mostrarAdmin = () =>
  render(
    <MemoryRouter initialEntries={['/admin']}>
      <Routes>
        <Route path="/admin" element={<Admin />} />
        <Route path="/iniciarSesion" element={<h1>Pantalla de login</h1>} />
      </Routes>
    </MemoryRouter>,
  )

const entrarComo = (rol: keyof typeof USUARIOS_PRUEBA) => guardarSesion(USUARIOS_PRUEBA[rol], false, 'token-de-prueba')

beforeEach(() => {
  cerrarSesion()
  vi.mocked(productosApi.crear).mockReset()
  vi.mocked(productosApi.actualizar).mockReset()
  vi.mocked(productosApi.eliminar).mockReset()
})

afterEach(() => {
  vi.restoreAllMocks()
})

describe('<Admin /> acceso', () => {
  it('sin sesión lleva a iniciar sesión', () => {
    mostrarAdmin()
    expect(screen.getByRole('heading', { name: 'Pantalla de login' })).toBeInTheDocument()
  })

  it('un cliente ve acceso restringido y no puede administrar', () => {
    entrarComo('cliente')
    mostrarAdmin()

    expect(screen.getByRole('heading', { name: /acceso restringido/i })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /crear producto/i })).not.toBeInTheDocument()
  })

  it('un vendedor tampoco puede administrar: ve acceso restringido', () => {
    entrarComo('vendedor')
    mostrarAdmin()

    expect(screen.getByRole('heading', { name: /acceso restringido/i })).toBeInTheDocument()
    expect(screen.queryByRole('table')).not.toBeInTheDocument()
  })

  it('el administrador ve el panel con todos los productos', () => {
    entrarComo('administrador')
    mostrarAdmin()

    expect(screen.getByRole('heading', { name: /panel de administración/i })).toBeInTheDocument()
    expect(screen.getAllByRole('row')).toHaveLength(30) // encabezado + 29 productos
    expect(screen.getByText('Mostrando 29 de 29 productos')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Editar Playstation 5' })).toBeInTheDocument()
  })
})

describe('<Admin /> crear', () => {
  beforeEach(() => entrarComo('administrador'))

  it('crea un producto nuevo (POST) y lo muestra en la tabla', async () => {
    const usuario = userEvent.setup()
    vi.mocked(productosApi.crear).mockResolvedValue(productoApi({}))
    mostrarAdmin()

    await usuario.type(screen.getByLabelText('Nombre'), 'Control DualSense')
    await usuario.selectOptions(screen.getByLabelText('Categoría'), 'accesorios')
    await usuario.type(screen.getByLabelText('Precio (CLP)'), '69990')
    await usuario.type(screen.getByLabelText('Descripción'), 'Control inalámbrico para PS5.')
    await usuario.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Producto «Control DualSense» creado.')
    expect(productosApi.crear).toHaveBeenCalledWith({
      nombre: 'Control DualSense',
      categoria: 'accesorios',
      descripcion: 'Control inalámbrico para PS5.',
      precio: 69990,
      imagen: undefined,
    })
    expect(screen.getByRole('button', { name: 'Editar Control DualSense' })).toBeInTheDocument()
    expect(screen.getByText('$69.990')).toBeInTheDocument()
    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(productos.leerTodos()).toHaveLength(30)
    expect(productos.porCategoria('accesorios').map((p) => p.nombre)).toContain('Control DualSense')
  })

  it('muestra el error del backend (400) y no agrega nada a la tabla', async () => {
    const usuario = userEvent.setup()
    vi.mocked(productosApi.crear).mockRejectedValue(
      new ErrorApi('Hay datos inválidos.', 400, { precio: 'El precio debe ser mayor o igual a 0.' }),
    )
    mostrarAdmin()

    await usuario.type(screen.getByLabelText('Nombre'), 'Producto raro')
    await usuario.type(screen.getByLabelText('Precio (CLP)'), '5')
    await usuario.type(screen.getByLabelText('Descripción'), 'Descripción válida.')
    await usuario.click(screen.getByRole('button', { name: 'Crear producto' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('El precio debe ser mayor o igual a 0.')
    expect(productos.leerTodos()).toHaveLength(29)
  })

  it('revisa los datos antes de llamar al backend si faltan campos', async () => {
    const usuario = userEvent.setup()
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Crear producto' }))
    expect(screen.getByRole('alert')).toHaveTextContent('El campo "nombre" es obligatorio.')

    await usuario.type(screen.getByLabelText('Nombre'), 'Sin precio')
    await usuario.type(screen.getByLabelText('Descripción'), 'Falta el precio.')
    await usuario.click(screen.getByRole('button', { name: 'Crear producto' }))
    expect(screen.getByRole('alert')).toHaveTextContent(/precio/i)

    expect(productos.leerTodos()).toHaveLength(29)
    expect(productosApi.crear).not.toHaveBeenCalled()
  })
})

describe('<Admin /> actualizar', () => {
  beforeEach(() => entrarComo('administrador'))

  it('Editar carga el producto en el formulario', async () => {
    const usuario = userEvent.setup()
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Editar Playstation 5' }))

    expect(screen.getByLabelText('Nombre')).toHaveValue('Playstation 5')
    expect(screen.getByLabelText('Categoría')).toHaveValue('consolas')
    expect(screen.getByLabelText('Precio (CLP)')).toHaveValue(799990)
    expect(screen.getByRole('button', { name: 'Guardar cambios' })).toBeInTheDocument()
  })

  it('Guardar cambios actualiza el producto (PUT), conserva su imagen y refresca la tabla', async () => {
    const usuario = userEvent.setup()
    const imagenOriginal = productos.leerPorId(1)!.imagen
    vi.mocked(productosApi.actualizar).mockResolvedValue(
      productoApi({ id: 1, categoria: 'consolas', nombre: 'Playstation 5', precio: 700000, imagen: 'ps5.webp' }),
    )
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Editar Playstation 5' }))
    await usuario.clear(screen.getByLabelText('Precio (CLP)'))
    await usuario.type(screen.getByLabelText('Precio (CLP)'), '700000')
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Producto «Playstation 5» actualizado.')
    // Al backend se le envía el nombre del archivo de la imagen, no la ruta que genera Vite
    expect(productosApi.actualizar).toHaveBeenCalledWith(1, expect.objectContaining({ precio: 700000, imagen: 'ps5.webp' }))
    expect(screen.getByText('$700.000')).toBeInTheDocument()
    expect(productos.leerPorId(1)).toMatchObject({ precio: 700000, imagen: imagenOriginal })
    expect(screen.getByRole('button', { name: 'Crear producto' })).toBeInTheDocument()
  })

  it('un precio inválido al editar muestra el error y no cambia el producto', async () => {
    const usuario = userEvent.setup()
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Editar Playstation 5' }))
    await usuario.clear(screen.getByLabelText('Precio (CLP)'))
    await usuario.click(screen.getByRole('button', { name: 'Guardar cambios' }))

    expect(screen.getByRole('alert')).toHaveTextContent(/precio/i)
    expect(productos.leerPorId(1)!.precio).toBe(799990)
    expect(productosApi.actualizar).not.toHaveBeenCalled()
  })

  it('Cancelar edición vacía el formulario', async () => {
    const usuario = userEvent.setup()
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Editar Playstation 5' }))
    await usuario.click(screen.getByRole('button', { name: 'Cancelar edición' }))

    expect(screen.getByLabelText('Nombre')).toHaveValue('')
    expect(screen.getByRole('button', { name: 'Crear producto' })).toBeInTheDocument()
  })
})

describe('<Admin /> eliminar', () => {
  beforeEach(() => entrarComo('administrador'))

  it('elimina el producto (DELETE) cuando se confirma', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(productosApi.eliminar).mockResolvedValue(undefined)
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Eliminar Playstation 5' }))

    expect(await screen.findByRole('status')).toHaveTextContent('Producto «Playstation 5» eliminado.')
    expect(productosApi.eliminar).toHaveBeenCalledWith(1)
    expect(screen.queryByRole('button', { name: 'Editar Playstation 5' })).not.toBeInTheDocument()
    expect(productos.leerPorId(1)).toBeNull()
    expect(screen.getByText('Mostrando 28 de 28 productos')).toBeInTheDocument()
  })

  it('no elimina nada si se cancela la confirmación', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(false)
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Eliminar Playstation 5' }))

    expect(productos.leerPorId(1)).not.toBeNull()
    expect(screen.getByRole('button', { name: 'Editar Playstation 5' })).toBeInTheDocument()
    expect(productosApi.eliminar).not.toHaveBeenCalled()
  })

  it('si el backend rechaza el borrado, el producto sigue en la tabla', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(productosApi.eliminar).mockRejectedValue(new ErrorApi('No tienes permisos para esta acción.', 403))
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Eliminar Playstation 5' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('No tienes permisos para esta acción.')
    expect(productos.leerPorId(1)).not.toBeNull()
  })

  it('un producto eliminado también sale del carro', async () => {
    const usuario = userEvent.setup()
    vi.spyOn(window, 'confirm').mockReturnValue(true)
    vi.mocked(productosApi.eliminar).mockResolvedValue(undefined)
    carro.agregar(1)
    mostrarAdmin()

    await usuario.click(screen.getByRole('button', { name: 'Eliminar Playstation 5' }))

    await screen.findByRole('status')
    expect(carro.leerTodos()).toEqual([])
  })
})

describe('<Admin /> filtro', () => {
  beforeEach(() => entrarComo('administrador'))

  it('filtra la tabla por categoría', async () => {
    const usuario = userEvent.setup()
    mostrarAdmin()

    await usuario.selectOptions(screen.getByLabelText('Filtrar por categoría'), 'consolas')

    const filas = screen.getAllByRole('row')
    expect(filas).toHaveLength(5) // encabezado + 4 consolas
    expect(within(filas[1]).getByText('Playstation 5')).toBeInTheDocument()
    expect(screen.getByText('Mostrando 4 de 29 productos')).toBeInTheDocument()
  })
})
