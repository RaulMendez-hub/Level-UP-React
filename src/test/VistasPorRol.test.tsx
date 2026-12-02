import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { pedidosApi, productosApi } from '../api/servicios'
import type { PedidoApi, ProductoApi } from '../api/tipos'
import { Navbar } from '../Components/shared/Navbar'
import { cerrarSesion, guardarSesion } from '../js/sesion'
import { Pedidos } from '../views/Pedidos'
import { Vendedor } from '../views/Vendedor'

vi.mock('../api/servicios')

const VENDEDOR = { id: 3, nombre: 'Vendedor', email: 'vendedor@levelup.cl', rol: 'vendedor' as const }
const ADMIN = { id: 1, nombre: 'Admin', email: 'admin@levelup.cl', rol: 'administrador' as const }
const CLIENTE = { id: 2, nombre: 'Cliente', email: 'cliente@levelup.cl', rol: 'cliente' as const }

const productoPs5: ProductoApi = {
  id: 1, categoria: 'consolas', nombre: 'Playstation 5', descripcion: 'Consola de Sony.', precio: 799990, imagen: 'ps5.webp',
}

const pedido = (cambios: Partial<PedidoApi> = {}): PedidoApi => ({
  id: 5,
  usuarioId: 2,
  usuarioEmail: 'cliente@levelup.cl',
  fecha: '2026-11-28T12:00:00Z',
  estado: 'recibido',
  items: [{ productoId: 1, nombre: 'Playstation 5', precio: 799990, cantidad: 1, subtotal: 799990 }],
  subtotal: 799990,
  descuento: 0,
  total: 799990,
  entrega: {
    nombre: 'Cliente', email: 'cliente@levelup.cl', telefono: '+56912345678', region: 'Valparaíso',
    comuna: 'Viña del Mar', calle: 'Calle 1', numero: '10',
  },
  ...cambios,
})

const mostrar = (ruta: string) =>
  render(
    <MemoryRouter initialEntries={[ruta]}>
      <Navbar />
      <Routes>
        <Route path="/vendedor" element={<Vendedor />} />
        <Route path="/pedidos" element={<Pedidos />} />
        <Route path="/iniciarSesion" element={<h1>Pantalla de login</h1>} />
      </Routes>
    </MemoryRouter>,
  )

beforeEach(() => {
  cerrarSesion()
  vi.mocked(productosApi.listar).mockReset().mockResolvedValue([productoPs5])
  vi.mocked(productosApi.obtener).mockReset().mockResolvedValue(productoPs5)
  vi.mocked(pedidosApi.todos).mockReset().mockResolvedValue([pedido()])
  vi.mocked(pedidosApi.obtener).mockReset().mockResolvedValue(pedido())
  vi.mocked(pedidosApi.cambiarEstado).mockReset()
})

describe('menú según el rol', () => {
  it('el vendedor solo ve Productos y Pedidos (sin tienda, carro ni administración)', () => {
    guardarSesion(VENDEDOR, false, 'token')
    mostrar('/vendedor')

    const menu = screen.getByRole('navigation')
    expect(within(menu).getByRole('link', { name: 'Productos' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Pedidos' })).toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: /home/i })).not.toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: /consolas/i })).not.toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: /administración/i })).not.toBeInTheDocument()
    expect(within(menu).queryByPlaceholderText('Buscar')).not.toBeInTheDocument()
  })

  it('el cliente solo ve la tienda', () => {
    guardarSesion(CLIENTE, false, 'token')
    mostrar('/vendedor')

    const menu = screen.getByRole('navigation')
    expect(within(menu).getByRole('link', { name: /home/i })).toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: /administración/i })).not.toBeInTheDocument()
    expect(within(menu).queryByRole('link', { name: 'Pedidos' })).not.toBeInTheDocument()
  })

  it('el administrador ve la tienda, Administración y Pedidos', () => {
    guardarSesion(ADMIN, false, 'token')
    mostrar('/pedidos')

    const menu = screen.getByRole('navigation')
    expect(within(menu).getByRole('link', { name: /administración/i })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: 'Pedidos' })).toBeInTheDocument()
    expect(within(menu).getByRole('link', { name: /home/i })).toBeInTheDocument()
  })
})

describe('<Vendedor /> productos (solo lectura)', () => {
  it('sin sesión lleva a iniciar sesión', () => {
    mostrar('/vendedor')
    expect(screen.getByRole('heading', { name: 'Pantalla de login' })).toBeInTheDocument()
  })

  it('un cliente no puede entrar', () => {
    guardarSesion(CLIENTE, false, 'token')
    mostrar('/vendedor')
    expect(screen.getByRole('heading', { name: /acceso restringido/i })).toBeInTheDocument()
  })

  it('el vendedor ve la lista y el detalle, sin botones de crear, editar ni eliminar', async () => {
    const usuario = userEvent.setup()
    guardarSesion(VENDEDOR, false, 'token')
    mostrar('/vendedor')

    expect(await screen.findByRole('button', { name: 'Ver detalle de Playstation 5' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /editar|eliminar|crear/i })).not.toBeInTheDocument()

    await usuario.click(screen.getByRole('button', { name: 'Ver detalle de Playstation 5' }))

    const detalle = await screen.findByRole('region', { name: 'Detalle del producto' })
    expect(detalle).toHaveTextContent('Consola de Sony.')
    expect(detalle).toHaveTextContent('$799.990')
    expect(productosApi.obtener).toHaveBeenCalledWith(1)
  })
})

describe('<Pedidos /> lista y detalle', () => {
  it('un cliente no puede ver los pedidos de la tienda', () => {
    guardarSesion(CLIENTE, false, 'token')
    mostrar('/pedidos')
    expect(screen.getByRole('heading', { name: /acceso restringido/i })).toBeInTheDocument()
    expect(pedidosApi.todos).not.toHaveBeenCalled()
  })

  it('el vendedor ve la lista y el detalle, pero no puede cambiar el estado', async () => {
    const usuario = userEvent.setup()
    guardarSesion(VENDEDOR, false, 'token')
    mostrar('/pedidos')

    await usuario.click(await screen.findByRole('button', { name: 'Ver detalle del pedido 5' }))

    const detalle = await screen.findByRole('region', { name: 'Detalle del pedido' })
    expect(detalle).toHaveTextContent('Playstation 5 × 1')
    expect(detalle).toHaveTextContent('Calle 1 10, Viña del Mar, Valparaíso')
    expect(within(detalle).queryByRole('button', { name: /marcar como/i })).not.toBeInTheDocument()
  })

  it('el administrador cambia el estado con las transiciones permitidas (PATCH)', async () => {
    const usuario = userEvent.setup()
    guardarSesion(ADMIN, false, 'token')
    vi.mocked(pedidosApi.cambiarEstado).mockResolvedValue(pedido({ estado: 'preparando' }))
    mostrar('/pedidos')

    await usuario.click(await screen.findByRole('button', { name: 'Ver detalle del pedido 5' }))
    const detalle = await screen.findByRole('region', { name: 'Detalle del pedido' })
    expect(within(detalle).getByRole('button', { name: 'Marcar como preparando' })).toBeInTheDocument()
    expect(within(detalle).getByRole('button', { name: 'Marcar como cancelado' })).toBeInTheDocument()
    expect(within(detalle).queryByRole('button', { name: 'Marcar como entregado' })).not.toBeInTheDocument()

    await usuario.click(within(detalle).getByRole('button', { name: 'Marcar como preparando' }))

    expect(await screen.findByRole('status')).toHaveTextContent('El pedido n.º 5 ahora está preparando.')
    expect(pedidosApi.cambiarEstado).toHaveBeenCalledWith(5, 'preparando')
    expect(within(screen.getByRole('table')).getByText('Preparando')).toBeInTheDocument()
  })
})
