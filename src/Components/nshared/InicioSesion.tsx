import { useState, type FormEvent } from "react"
import { Navigate } from "react-router-dom"
import { mensajeDeError } from "../../api/http"
import { authApi } from "../../api/servicios"
import type { Rol } from "../../js/BaseDeDatos"
import { guardarSesion } from "../../js/sesion"

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/** Pantalla a la que va cada rol después de iniciar sesión. */
const INICIO_POR_ROL: Record<Rol, string> = {
  administrador: "/Admin",
  vendedor: "/vendedor",
  cliente: "/",
}

export const InicioSesion = () => {
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [recordar, setRecordar] = useState(false)
  const [errorEmail, setErrorEmail] = useState("")
  const [errorPassword, setErrorPassword] = useState("")
  const [errorLogin, setErrorLogin] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [destino, setDestino] = useState<string | null>(null)

  const manejarEnvio = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const correo = email.trim()

    // 1) Validar que los campos estén bien escritos
    const mensajeEmail =
      correo === ""
        ? "Ingresa tu correo electrónico."
        : !REGEX_EMAIL.test(correo)
          ? "El correo electrónico no es válido."
          : ""
    const mensajePassword = password === "" ? "Ingresa tu contraseña." : ""
    setErrorEmail(mensajeEmail)
    setErrorPassword(mensajePassword)
    setErrorLogin("")
    if (mensajeEmail || mensajePassword) return

    // 2) Validar las credenciales en el backend (POST /api/v1/auth/login) y recibir el token JWT
    setEnviando(true)
    try {
      const respuesta = await authApi.login(correo, password)
      // 3) Guardar la sesión (usuario + token) y entrar a la pantalla que corresponde al rol
      guardarSesion(respuesta.usuario, recordar, respuesta.token)
      setDestino(INICIO_POR_ROL[respuesta.usuario.rol] ?? "/")
    } catch (e) {
      setErrorLogin(mensajeDeError(e, "No se pudo iniciar sesión."))
    } finally {
      setEnviando(false)
    }
  }

  if (destino) {
    return <Navigate to={destino} replace />
  }

  return (
    <div>
        <h1>Iniciar sesión</h1>
        <p className="sub">Ingresa tus credenciales para continuar</p>
        <p className="nota">
            <span className="req">*</span> Campo obligatorio
        </p>
        <form id="loginForm" noValidate onSubmit={manejarEnvio}>
            <div className="field">
            <label htmlFor="email">
                Correo electrónico <span className="req">*</span>
            </label>
            <input
                aria-required="true"
                autoComplete="username"
                id="email"
                name="email"
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ejemplo@correo.com"
                required
                type="email"
                value={email}
            />
            <small className="error" id="emailError">{errorEmail}</small>
            </div>
            <div className="field">
            <label htmlFor="password">
                Contraseña <span className="req">*</span>
            </label>
            <input
                aria-required="true"
                autoComplete="current-password"
                id="password"
                name="password"
                onChange={(e) => setPassword(e.target.value)}
                required
                type="password"
                value={password}
            />
            <small className="error" id="passwordError">{errorPassword}</small>
            </div>
            <div className="options">
            <label>
                <input
                    checked={recordar}
                    id="remember"
                    onChange={(e) => setRecordar(e.target.checked)}
                    type="checkbox"
                /> Recordarme
            </label>
            </div>
            {errorLogin && (
              <small className="error" id="loginError" role="alert">{errorLogin}</small>
            )}
            <button disabled={enviando} type="submit">{enviando ? "Entrando…" : "Entrar"}</button>
        </form>
    </div>
  )
}
