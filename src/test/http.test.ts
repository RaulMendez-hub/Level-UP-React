import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { ErrorApi, mensajeDeError, solicitar } from '../api/http'
import { aReferenciaImagen, resolverImagen } from '../api/imagenes'
import { guardarSesion, obtenerSesion, obtenerToken, cerrarSesion } from '../js/sesion'

const respuesta = (estado: number, cuerpo?: unknown) =>
  new Response(cuerpo === undefined ? null : JSON.stringify(cuerpo), { status: estado })

beforeEach(() => {
  cerrarSesion()
})

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('solicitar (cliente fetch de la API)', () => {
  it('llama a /api/v1 con el token Bearer y devuelve el JSON', async () => {
    guardarSesion({ id: 1, nombre: 'Admin', email: 'admin@levelup.cl', rol: 'administrador' }, false, 'token-123')
    const fetchFalso = vi.fn().mockResolvedValue(respuesta(200, [{ id: 1 }]))
    vi.stubGlobal('fetch', fetchFalso)

    const datos = await solicitar('/productos')

    expect(datos).toEqual([{ id: 1 }])
    const [url, opciones] = fetchFalso.mock.calls[0]
    expect(url).toBe('/api/v1/productos')
    expect(opciones.method).toBe('GET')
    expect(opciones.headers.Authorization).toBe('Bearer token-123')
  })

  it('envía el cuerpo como JSON y no manda token en login/registro', async () => {
    guardarSesion({ id: 1, nombre: 'Admin', email: 'admin@levelup.cl', rol: 'administrador' }, false, 'token-123')
    const fetchFalso = vi.fn().mockResolvedValue(respuesta(200, { ok: true }))
    vi.stubGlobal('fetch', fetchFalso)

    await solicitar('/auth/login', { metodo: 'POST', cuerpo: { email: 'a@b.cl' }, autenticado: false })

    const [, opciones] = fetchFalso.mock.calls[0]
    expect(opciones.method).toBe('POST')
    expect(opciones.headers['Content-Type']).toBe('application/json')
    expect(opciones.headers.Authorization).toBeUndefined()
    expect(opciones.body).toBe(JSON.stringify({ email: 'a@b.cl' }))
  })

  it('una respuesta 204 devuelve undefined', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(204)))
    await expect(solicitar('/productos/1', { metodo: 'DELETE' })).resolves.toBeUndefined()
  })

  it('convierte el error uniforme del backend en ErrorApi con detalle por campo', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(
        respuesta(400, { status: 400, message: 'Hay datos inválidos.', errores: { precio: 'El precio no es válido.' } }),
      ),
    )

    const error = (await solicitar('/productos', { metodo: 'POST', cuerpo: {} }).catch((e) => e)) as ErrorApi

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error.estado).toBe(400)
    expect(error.errores).toEqual({ precio: 'El precio no es válido.' })
    expect(mensajeDeError(error)).toBe('El precio no es válido.')
  })

  it('un 401 con sesión activa la cierra (token vencido)', async () => {
    guardarSesion({ id: 2, nombre: 'Cliente', email: 'c@levelup.cl', rol: 'cliente' }, true, 'token-viejo')
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(respuesta(401, { status: 401, message: 'Debes iniciar sesión.' })))

    await expect(solicitar('/pedidos/mis-pedidos')).rejects.toMatchObject({ estado: 401 })

    expect(obtenerSesion()).toBeNull()
    expect(obtenerToken()).toBeNull()
  })

  it('un 401 en el login (sin token) no toca la sesión y muestra el mensaje del servidor', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockResolvedValue(respuesta(401, { status: 401, message: 'Correo o contraseña incorrectos.' })),
    )

    const error = await solicitar('/auth/login', { metodo: 'POST', cuerpo: {}, autenticado: false }).catch((e) => e)

    expect(mensajeDeError(error)).toBe('Correo o contraseña incorrectos.')
  })

  it('si el servidor no responde, explica que el backend no está disponible', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = (await solicitar('/productos').catch((e) => e)) as ErrorApi

    expect(error).toBeInstanceOf(ErrorApi)
    expect(error.estado).toBe(0)
    expect(error.message).toMatch(/no se pudo conectar/i)
  })
})

describe('sesión con token', () => {
  it('"recordarme" guarda en localStorage y sin recordar en sessionStorage', () => {
    const usuario = { id: 2, nombre: 'Cliente', email: 'c@levelup.cl', rol: 'cliente' as const }

    guardarSesion(usuario, true, 'abc')
    expect(localStorage.getItem('tokenActual')).toBe('abc')
    expect(sessionStorage.getItem('tokenActual')).toBeNull()

    guardarSesion(usuario, false, 'def')
    expect(localStorage.getItem('tokenActual')).toBeNull()
    expect(sessionStorage.getItem('tokenActual')).toBe('def')
    expect(obtenerSesion()).toEqual(usuario)
  })

  it('cerrar sesión borra usuario y token', () => {
    guardarSesion({ id: 2, nombre: 'Cliente', email: 'c@levelup.cl', rol: 'cliente' }, true, 'abc')
    cerrarSesion()
    expect(obtenerSesion()).toBeNull()
    expect(obtenerToken()).toBeNull()
  })
})

describe('imágenes', () => {
  it('traduce el nombre de archivo del backend a la ruta de la imagen y viceversa', () => {
    const url = resolverImagen('ps5.webp')
    expect(url).toBeDefined()
    expect(url).not.toBe('ps5.webp')
    expect(aReferenciaImagen(url)).toBe('ps5.webp')
  })

  it('deja igual las URL completas y devuelve undefined si no hay imagen', () => {
    expect(resolverImagen('https://sitio.cl/foto.png')).toBe('https://sitio.cl/foto.png')
    expect(resolverImagen(null)).toBeUndefined()
    expect(aReferenciaImagen('')).toBeUndefined()
  })
})
