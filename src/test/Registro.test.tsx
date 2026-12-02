import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../api/http'
import { authApi } from '../api/servicios'
import { RegistroComponentes } from '../Components/nshared/RegistroComponentes'
import { cerrarSesion, obtenerSesion, obtenerToken } from '../js/sesion'

vi.mock('../api/servicios')

const mostrar = () =>
  render(
    <MemoryRouter initialEntries={['/registro']}>
      <Routes>
        <Route path="/registro" element={<RegistroComponentes />} />
        <Route path="/" element={<h1>Tienda</h1>} />
      </Routes>
    </MemoryRouter>,
  )

type Usuario = ReturnType<typeof userEvent.setup>

const completar = async (usuario: Usuario, cambios: { correo?: string; nacimiento?: string } = {}) => {
  await usuario.type(screen.getByLabelText(/^RUN/), '190110222')
  await usuario.type(screen.getByLabelText(/Fecha de Nacimiento/), cambios.nacimiento ?? '2000-05-17')
  await usuario.type(screen.getByLabelText(/^Nombre/), 'Camila')
  await usuario.type(screen.getByLabelText(/^Apellidos/), 'Rojas Pérez')
  await usuario.type(screen.getByLabelText(/Correo electrónico/), cambios.correo ?? 'camila@duoc.cl')
  await usuario.type(screen.getByLabelText(/^Contraseña/), 'secreto123')
  await usuario.type(screen.getByLabelText(/Confirmar Contraseña/), 'secreto123')
  await usuario.selectOptions(screen.getByLabelText(/Región/), 'Metropolitana de Santiago')
  await usuario.type(screen.getByLabelText(/Comuna/), 'Maipú')
  await usuario.type(screen.getByLabelText(/Dirección/), 'Los Aromos 123')
  await usuario.click(screen.getByLabelText(/Acepto los términos/))
}

beforeEach(() => {
  cerrarSesion()
  vi.mocked(authApi.registro).mockReset()
})

describe('<RegistroComponentes />', () => {
  it('muestra un mensaje por cada campo obligatorio y no llama a la API', async () => {
    const usuario = userEvent.setup()
    mostrar()

    await usuario.click(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }))

    expect(screen.getByText(/RUN debe tener entre 7 y 9/i)).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu fecha de nacimiento.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu nombre.')).toBeInTheDocument()
    expect(screen.getByText('Selecciona una región.')).toBeInTheDocument()
    expect(screen.getByText('Debes aceptar los términos y condiciones.')).toBeInTheDocument()
    expect(authApi.registro).not.toHaveBeenCalled()
  })

  it('rechaza menores de 18 años y correos de otros dominios', async () => {
    const usuario = userEvent.setup()
    mostrar()

    await completar(usuario, { nacimiento: '2015-01-01', correo: 'camila@hotmail.com' })
    await usuario.click(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }))

    expect(screen.getByText('Debes ser mayor de 18 años para registrarte.')).toBeInTheDocument()
    expect(screen.getByText(/Solo se aceptan correos @duoc.cl/, { selector: '.invalid-feedback' })).toBeInTheDocument()
    expect(authApi.registro).not.toHaveBeenCalled()
  })

  it('avisa del descuento solo con correo Duoc', async () => {
    const usuario = userEvent.setup()
    mostrar()

    await usuario.type(screen.getByLabelText(/Correo electrónico/), 'alguien@gmail.com')
    expect(screen.queryByText(/20% de descuento/)).not.toBeInTheDocument()

    await usuario.clear(screen.getByLabelText(/Correo electrónico/))
    await usuario.type(screen.getByLabelText(/Correo electrónico/), 'alguien@duoc.cl')
    expect(screen.getByText(/20% de descuento/)).toBeInTheDocument()
  })

  it('con datos válidos crea la cuenta (POST), guarda el token y entra a la tienda', async () => {
    const usuario = userEvent.setup()
    vi.mocked(authApi.registro).mockResolvedValue({
      token: 'jwt-nuevo',
      tipo: 'Bearer',
      expiraEnSegundos: 7200,
      usuario: { id: 9, nombre: 'Camila', email: 'camila@duoc.cl', rol: 'cliente' },
    })
    mostrar()

    await completar(usuario)
    await usuario.click(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }))

    expect(await screen.findByRole('heading', { name: 'Tienda' })).toBeInTheDocument()
    expect(authApi.registro).toHaveBeenCalledWith({
      run: '190110222',
      nombre: 'Camila',
      apellidos: 'Rojas Pérez',
      fechaNacimiento: '2000-05-17',
      email: 'camila@duoc.cl',
      password: 'secreto123',
      region: 'Metropolitana de Santiago',
      comuna: 'Maipú',
      direccion: 'Los Aromos 123',
    })
    expect(obtenerToken()).toBe('jwt-nuevo')
    expect(obtenerSesion()).toMatchObject({ email: 'camila@duoc.cl', rol: 'cliente' })
  })

  it('si el correo ya existe (409) muestra el mensaje del servidor y no inicia sesión', async () => {
    const usuario = userEvent.setup()
    vi.mocked(authApi.registro).mockRejectedValue(new ErrorApi('Ya existe una cuenta con ese correo.', 409))
    mostrar()

    await completar(usuario)
    await usuario.click(screen.getByRole('button', { name: 'REGISTRAR CUENTA' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Ya existe una cuenta con ese correo.')
    expect(obtenerSesion()).toBeNull()
  })
})
