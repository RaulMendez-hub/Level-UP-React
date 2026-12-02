import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi } from '../api/http'
import { authApi } from '../api/servicios'
import type { AuthRespuesta } from '../api/tipos'
import { InicioSesion } from '../Components/nshared/InicioSesion'
import type { Rol } from '../js/BaseDeDatos'
import { cerrarSesion, obtenerSesion, obtenerToken } from '../js/sesion'

vi.mock('../api/servicios')

const mostrar = () =>
  render(
    <MemoryRouter initialEntries={['/iniciarSesion']}>
      <Routes>
        <Route path="/iniciarSesion" element={<InicioSesion />} />
        <Route path="/" element={<h1>Tienda</h1>} />
        <Route path="/Admin" element={<h1>Panel admin</h1>} />
        <Route path="/vendedor" element={<h1>Panel vendedor</h1>} />
      </Routes>
    </MemoryRouter>,
  )

const respuestaAuth = (rol: Rol, email: string): AuthRespuesta => ({
  token: `jwt-${rol}`,
  tipo: 'Bearer',
  expiraEnSegundos: 7200,
  usuario: { id: 1, nombre: 'Persona', email, rol },
})

beforeEach(() => {
  cerrarSesion()
  vi.mocked(authApi.login).mockReset()
})

describe('<InicioSesion /> con el backend', () => {
  it('valida los campos antes de llamar a la API', async () => {
    const usuario = userEvent.setup()
    mostrar()

    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(screen.getByText('Ingresa tu correo electrónico.')).toBeInTheDocument()
    expect(screen.getByText('Ingresa tu contraseña.')).toBeInTheDocument()
    expect(authApi.login).not.toHaveBeenCalled()
  })

  it.each([
    ['administrador', 'admin@levelup.cl', 'Panel admin'],
    ['vendedor', 'vendedor@levelup.cl', 'Panel vendedor'],
    ['cliente', 'cliente@levelup.cl', 'Tienda'],
  ] as const)('un %s entra y va a su pantalla, con el token guardado', async (rol, correo, pantalla) => {
    const usuario = userEvent.setup()
    vi.mocked(authApi.login).mockResolvedValue(respuestaAuth(rol, correo))
    mostrar()

    await usuario.type(screen.getByLabelText(/correo electrónico/i), correo)
    await usuario.type(screen.getByLabelText(/contraseña/i), 'clave-123')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('heading', { name: pantalla })).toBeInTheDocument()
    expect(authApi.login).toHaveBeenCalledWith(correo, 'clave-123')
    expect(obtenerToken()).toBe(`jwt-${rol}`)
    expect(obtenerSesion()).toMatchObject({ email: correo, rol })
  })

  it('credenciales incorrectas: muestra el mensaje del servidor y no inicia sesión', async () => {
    const usuario = userEvent.setup()
    vi.mocked(authApi.login).mockRejectedValue(new ErrorApi('Correo o contraseña incorrectos.', 401))
    mostrar()

    await usuario.type(screen.getByLabelText(/correo electrónico/i), 'cliente@levelup.cl')
    await usuario.type(screen.getByLabelText(/contraseña/i), 'mala')
    await usuario.click(screen.getByRole('button', { name: 'Entrar' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('Correo o contraseña incorrectos.')
    expect(obtenerSesion()).toBeNull()
    expect(obtenerToken()).toBeNull()
  })
})
