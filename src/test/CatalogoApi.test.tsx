import { act, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { cargarCatalogo } from '../api/catalogo'
import { ErrorApi } from '../api/http'
import { eventosApi, noticiasApi, productosApi } from '../api/servicios'
import type { ProductoApi } from '../api/tipos'
import { AvisoCatalogo } from '../Components/shared/AvisoCatalogo'
import { CardsConsolas } from '../Components/nshared/CardsConsolas'
import { carro, eventos, noticias, productos, reiniciarBaseDeDatos, type Producto } from '../js/BaseDeDatos'

vi.mock('../api/servicios')

const ps5Api: ProductoApi = {
  id: 10, categoria: 'consolas', nombre: 'Playstation 5', descripcion: 'Consola de Sony.', precio: 799990, imagen: 'ps5.webp',
}

const ps5Local: Producto = {
  id: 10, categoria: 'consolas', nombre: 'Playstation 5', descripcion: 'Consola de Sony.', precio: 799990,
}

beforeEach(() => {
  reiniciarBaseDeDatos() // sin datos locales: la tienda parte vacía hasta que responde el backend
  vi.mocked(productosApi.listar).mockReset()
  vi.mocked(eventosApi.listar).mockReset()
  vi.mocked(noticiasApi.listar).mockReset()
})

describe('catálogo desde el backend', () => {
  it('sin datos del backend la tienda está vacía (no hay datos de ejemplo)', () => {
    expect(productos.leerTodos()).toEqual([])
    expect(eventos.leerTodos()).toEqual([])
    expect(noticias.leerTodos()).toEqual([])
    expect(carro.leerTodos()).toEqual([])
  })

  it('cargarCatalogo deja en el almacén lo que entrega la API, con las imágenes resueltas', async () => {
    vi.mocked(productosApi.listar).mockResolvedValue([ps5Api])
    vi.mocked(eventosApi.listar).mockResolvedValue([
      {
        id: 1, nombre: 'Expogame', descripcion: 'Feria', fechaInicio: '2026-10-02', fechaFin: '2026-10-04',
        fechaTexto: null, lugar: 'Santiago', urlUbicacion: null, imagen: 'expogame.jpeg',
      },
    ])
    vi.mocked(noticiasApi.listar).mockResolvedValue([{ id: 1, titulo: 'GTA VI', descripcion: 'Sale pronto', imagen: null }])

    await cargarCatalogo()

    expect(productos.leerPorId(10)).toMatchObject({ nombre: 'Playstation 5', precio: 799990 })
    expect(productos.leerPorId(10)!.imagen).not.toBe('ps5.webp') // nombre de archivo -> ruta real
    expect(eventos.leerTodos()).toHaveLength(1)
    expect(noticias.leerTodos()[0].titulo).toBe('GTA VI')
  })

  it('quita del carro los productos que ya no existen en el catálogo', async () => {
    productos.reemplazar([ps5Local, { ...ps5Local, id: 11, nombre: 'Otro' }])
    carro.agregar(10)
    carro.agregar(11)
    vi.mocked(productosApi.listar).mockResolvedValue([ps5Api])
    vi.mocked(eventosApi.listar).mockResolvedValue([])
    vi.mocked(noticiasApi.listar).mockResolvedValue([])

    await cargarCatalogo()

    expect(carro.leerTodos().map((i) => i.productoId)).toEqual([10])
  })

  it('si una de las llamadas falla, no se modifica el almacén y se propaga el error', async () => {
    productos.reemplazar([ps5Local])
    vi.mocked(productosApi.listar).mockRejectedValue(new ErrorApi('sin conexión', 0))
    vi.mocked(eventosApi.listar).mockResolvedValue([])
    vi.mocked(noticiasApi.listar).mockResolvedValue([])

    await expect(cargarCatalogo()).rejects.toBeInstanceOf(ErrorApi)

    expect(productos.leerTodos()).toHaveLength(1)
  })
})

describe('pantallas que se actualizan cuando llega el catálogo', () => {
  it('la página de consolas aparece vacía y se llena sola al recibir los productos', () => {
    render(
      <MemoryRouter>
        <CardsConsolas />
      </MemoryRouter>,
    )
    expect(screen.queryByText('Playstation 5')).not.toBeInTheDocument()

    act(() => {
      productos.reemplazar([ps5Local])
    })

    expect(screen.getByText('Playstation 5')).toBeInTheDocument()
    expect(screen.getByText('$799.990')).toBeInTheDocument()
  })
})

describe('<AvisoCatalogo />', () => {
  it('no muestra nada si el backend responde', async () => {
    vi.mocked(productosApi.listar).mockResolvedValue([ps5Api])
    vi.mocked(eventosApi.listar).mockResolvedValue([])
    vi.mocked(noticiasApi.listar).mockResolvedValue([])

    render(<AvisoCatalogo />)

    await act(async () => {})
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
    expect(productos.leerTodos()).toHaveLength(1)
  })

  it('avisa que el backend no responde y no inventa productos', async () => {
    vi.mocked(productosApi.listar).mockRejectedValue(new ErrorApi('No se pudo conectar con el servidor.', 0))
    vi.mocked(eventosApi.listar).mockResolvedValue([])
    vi.mocked(noticiasApi.listar).mockResolvedValue([])

    render(<AvisoCatalogo />)

    expect(await screen.findByRole('status')).toHaveTextContent(/no se pudo conectar con el servidor/i)
    expect(screen.getByRole('status')).toHaveTextContent(/backend esté en ejecución/i)
    expect(productos.leerTodos()).toEqual([])
  })
})
