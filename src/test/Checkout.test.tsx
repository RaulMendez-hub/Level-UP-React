import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../api/http'
import { pedidosApi } from '../api/servicios'
import type { PedidoApi } from '../api/tipos'
import { carro } from '../js/BaseDeDatos'
import { cerrarSesion, guardarSesion } from '../js/sesion'
import { Checkout } from '../views/Checkout'
import { USUARIOS_PRUEBA } from './datosPrueba'

// Las pruebas no llaman al backend real: se simula la capa de API.
vi.mock('../api/servicios')

const mostrarCheckout = () =>
  render(
    <MemoryRouter initialEntries={['/checkout']}>
      <Routes>
        <Route path="/checkout" element={<Checkout />} />
        <Route path="/iniciarSesion" element={<h1>Pantalla de login</h1>} />
        <Route path="/Carro" element={<h1>Pantalla del carro</h1>} />
        <Route path="/vendedor" element={<h1>Pantalla del vendedor</h1>} />
      </Routes>
    </MemoryRouter>,
  )

const entrarComoCliente = () => guardarSesion(USUARIOS_PRUEBA.cliente, false, 'token-de-prueba')

const pedidoCreado: PedidoApi = {
  id: 7,
  usuarioId: 2,
  usuarioEmail: 'cliente@levelup.cl',
  fecha: '2026-11-29T15:00:00Z',
  estado: 'recibido',
  items: [
    { productoId: 1, nombre: 'Playstation 5', precio: 799990, cantidad: 1, subtotal: 799990 },
    { productoId: 2, nombre: 'XBOX serie X', precio: 679990, cantidad: 2, subtotal: 1359980 },
  ],
  subtotal: 2159970,
  descuento: 0,
  total: 2159970,
  entrega: {
    nombre: 'Cliente de prueba',
    email: 'cliente@levelup.cl',
    telefono: '+56 9 1234 5678',
    region: 'Metropolitana de Santiago',
    comuna: 'Providencia',
    calle: 'Av. Providencia',
    numero: '1234',
    departamento: 'Depto 51',
    referencias: 'Timbre del segundo piso',
  },
}

const completarEntrega = async (usuario: ReturnType<typeof userEvent.setup>) => {
  await usuario.type(screen.getByLabelText('Teléfono'), '+56 9 1234 5678')
  await usuario.selectOptions(screen.getByLabelText('Región'), 'Metropolitana de Santiago')
  await usuario.type(screen.getByLabelText('Comuna'), 'Providencia')
  await usuario.type(screen.getByLabelText('Calle'), 'Av. Providencia')
  await usuario.type(screen.getByLabelText('Número'), '1234')
  await usuario.type(screen.getByLabelText('Departamento o casa (opcional)'), 'Depto 51')
  await usuario.type(screen.getByLabelText('Referencias (opcional)'), 'Timbre del segundo piso')
}

beforeEach(() => {
  cerrarSesion()
  vi.mocked(pedidosApi.crear).mockReset()
})

describe('<Checkout /> acceso', () => {
  it('sin sesión lleva a iniciar sesión', () => {
    carro.agregar(1)
    mostrarCheckout()
    expect(screen.getByRole('heading', { name: 'Pantalla de login' })).toBeInTheDocument()
  })

  it('con el carro vacío vuelve al carro', () => {
    entrarComoCliente()
    mostrarCheckout()
    expect(screen.getByRole('heading', { name: 'Pantalla del carro' })).toBeInTheDocument()
  })

  it('un vendedor no compra: lo lleva a su vista', () => {
    guardarSesion(USUARIOS_PRUEBA.vendedor, false, 'token')
    carro.agregar(1)
    mostrarCheckout()
    expect(screen.getByRole('heading', { name: 'Pantalla del vendedor' })).toBeInTheDocument()
  })
})

describe('<Checkout /> formulario', () => {
  beforeEach(() => {
    entrarComoCliente()
    carro.agregar(1) // Playstation 5: 799.990
    carro.agregar(2, 2) // XBOX serie X: 679.990 x 2
  })

  it('muestra el resumen del pedido y precarga el nombre y el correo del usuario', () => {
    mostrarCheckout()

    expect(screen.getByRole('heading', { level: 1, name: 'CHECKOUT' })).toBeInTheDocument()
    expect(screen.getByText('Playstation 5 × 1')).toBeInTheDocument()
    expect(screen.getByText('XBOX serie X × 2')).toBeInTheDocument()
    expect(screen.getByText(/^Total/)).toHaveTextContent('Total (3 productos): $2.159.970')
    expect(screen.getByLabelText('Nombre de quien recibe')).toHaveValue('Cliente de prueba')
    expect(screen.getByLabelText('Correo electrónico')).toHaveValue('cliente@levelup.cl')
    expect(screen.getByRole('link', { name: 'Volver al carro' })).toHaveAttribute('href', '/Carro')
  })

  it('pide los datos obligatorios que faltan y no llama al backend', async () => {
    const usuario = userEvent.setup()
    mostrarCheckout()

    await usuario.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(screen.getByText(/teléfono válido/i)).toBeInTheDocument()
    expect(screen.getByText('Selecciona la región.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa la comuna.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa la calle.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa el número.')).toBeInTheDocument()
    expect(screen.getByLabelText('Calle')).toHaveAttribute('aria-invalid', 'true')
    expect(pedidosApi.crear).not.toHaveBeenCalled()
    expect(carro.leerTodos()).toHaveLength(2)
  })

  it('rechaza un teléfono inválido', async () => {
    const usuario = userEvent.setup()
    mostrarCheckout()

    await usuario.type(screen.getByLabelText('Teléfono'), 'abc')
    await usuario.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(screen.getByText(/teléfono válido/i)).toBeInTheDocument()
    expect(pedidosApi.crear).not.toHaveBeenCalled()
  })

  it('con los datos completos envía solo producto y cantidad (POST), confirma el pedido y vacía el carro', async () => {
    const usuario = userEvent.setup()
    vi.mocked(pedidosApi.crear).mockResolvedValue(pedidoCreado)
    mostrarCheckout()

    await completarEntrega(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    const confirmacion = await screen.findByRole('status')
    expect(confirmacion).toHaveTextContent('¡Gracias por tu compra, Cliente de prueba!')
    expect(confirmacion).toHaveTextContent('Tu pedido n.º 7 quedó registrado por $2.159.970.')
    expect(confirmacion).toHaveTextContent(
      'Lo enviaremos a Av. Providencia 1234, Depto 51, Providencia, Metropolitana de Santiago.',
    )

    // El precio y el total los calcula el servidor: el cliente solo manda ids y cantidades.
    expect(pedidosApi.crear).toHaveBeenCalledWith({
      items: [
        { productoId: 1, cantidad: 1 },
        { productoId: 2, cantidad: 2 },
      ],
      entrega: expect.objectContaining({
        telefono: '+56 9 1234 5678',
        calle: 'Av. Providencia',
        referencias: 'Timbre del segundo piso',
      }),
    })
    expect(carro.leerTodos()).toEqual([])
  })

  it('si el backend rechaza el pedido muestra el motivo y conserva el carro', async () => {
    const usuario = userEvent.setup()
    vi.mocked(pedidosApi.crear).mockRejectedValue(new ErrorApi('Máximo 100 unidades por producto.', 400))
    mostrarCheckout()

    await completarEntrega(usuario)
    await usuario.click(screen.getByRole('button', { name: 'Confirmar pedido' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Máximo 100 unidades por producto.')
    expect(carro.leerTodos()).toHaveLength(2)
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })
})
