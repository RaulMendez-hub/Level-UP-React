import { useState, type FormEvent } from "react"
import { Link, Navigate } from "react-router-dom"
import { ErrorApi, mensajeDeError } from "../../api/http"
import { authApi } from "../../api/servicios"
import { REGIONES } from "../../js/BaseDeDatos"
import { guardarSesion } from "../../js/sesion"

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const REGEX_RUN = /^[0-9]{6,8}[0-9kK]$/
const DOMINIOS = ["@duoc.cl", "@profesor.duoc.cl", "@gmail.com"]

type Campo =
  | "run" | "fechaNacimiento" | "nombre" | "apellidos" | "email" | "password"
  | "confirmPassword" | "region" | "comuna" | "direccion" | "terminos"

const INICIAL = {
  run: "",
  fechaNacimiento: "",
  nombre: "",
  apellidos: "",
  email: "",
  password: "",
  confirmPassword: "",
  region: "",
  comuna: "",
  direccion: "",
}

const esMayorDeEdad = (fecha: string) => {
  const nacimiento = new Date(`${fecha}T00:00:00`)
  if (Number.isNaN(nacimiento.getTime())) return false
  const limite = new Date()
  limite.setFullYear(limite.getFullYear() - 18)
  return nacimiento <= limite
}

/** Las mismas reglas que valida el backend, para avisar antes de enviar. */
const validar = (d: typeof INICIAL, terminos: boolean) => {
  const errores: Partial<Record<Campo, string>> = {}
  const correo = d.email.trim().toLowerCase()
  if (!REGEX_RUN.test(d.run.trim())) errores.run = "El RUN debe tener entre 7 y 9 caracteres, sin puntos ni guion."
  if (d.fechaNacimiento === "") errores.fechaNacimiento = "Ingresa tu fecha de nacimiento."
  else if (!esMayorDeEdad(d.fechaNacimiento)) errores.fechaNacimiento = "Debes ser mayor de 18 años para registrarte."
  if (d.nombre.trim() === "") errores.nombre = "Ingresa tu nombre."
  if (d.apellidos.trim() === "") errores.apellidos = "Ingresa tus apellidos."
  if (!REGEX_EMAIL.test(correo)) errores.email = "Ingresa un correo válido."
  else if (!DOMINIOS.some((dominio) => correo.endsWith(dominio))) {
    errores.email = "Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com."
  }
  if (d.password.length < 6 || d.password.length > 72) errores.password = "La contraseña debe tener entre 6 y 72 caracteres."
  if (d.confirmPassword !== d.password) errores.confirmPassword = "Las contraseñas deben coincidir."
  if (!REGIONES.includes(d.region)) errores.region = "Selecciona una región."
  if (d.comuna.trim() === "") errores.comuna = "Ingresa tu comuna."
  if (d.direccion.trim() === "") errores.direccion = "Ingresa tu dirección."
  if (!terminos) errores.terminos = "Debes aceptar los términos y condiciones."
  return errores
}

export const RegistroComponentes = () => {
  const [datos, setDatos] = useState(INICIAL)
  const [terminos, setTerminos] = useState(false)
  const [errores, setErrores] = useState<Partial<Record<Campo, string>>>({})
  const [errorGeneral, setErrorGeneral] = useState("")
  const [enviando, setEnviando] = useState(false)
  const [registrado, setRegistrado] = useState(false)

  const cambiar = (campo: keyof typeof INICIAL) => (valor: string) => setDatos({ ...datos, [campo]: valor })
  const clase = (campo: Campo, base: string) => (errores[campo] ? `${base} is-invalid` : base)
  const aviso = (campo: Campo) =>
    errores[campo] ? <div className="invalid-feedback d-block" id={`${campo}Error`}>{errores[campo]}</div> : null

  const correo = datos.email.trim().toLowerCase()
  const tieneDescuento = correo.endsWith("@duoc.cl") || correo.endsWith("@profesor.duoc.cl")

  const enviar = async (evento: FormEvent<HTMLFormElement>) => {
    evento.preventDefault()
    const encontrados = validar(datos, terminos)
    setErrores(encontrados)
    setErrorGeneral("")
    if (Object.keys(encontrados).length > 0) return

    setEnviando(true)
    try {
      // POST /api/v1/auth/registro: crea la cuenta (rol cliente) y devuelve el token, así que se entra directo.
      const respuesta = await authApi.registro({
        run: datos.run.trim().toUpperCase(),
        nombre: datos.nombre.trim(),
        apellidos: datos.apellidos.trim(),
        fechaNacimiento: datos.fechaNacimiento,
        email: correo,
        password: datos.password,
        region: datos.region,
        comuna: datos.comuna.trim(),
        direccion: datos.direccion.trim(),
      })
      guardarSesion(respuesta.usuario, false, respuesta.token)
      setRegistrado(true)
    } catch (e) {
      // Los errores por campo que informa el backend se muestran junto a cada campo.
      if (e instanceof ErrorApi && Object.keys(e.errores).length > 0) {
        const porCampo: Partial<Record<Campo, string>> = {}
        for (const [campo, mensaje] of Object.entries(e.errores)) porCampo[campo as Campo] = mensaje
        setErrores(porCampo)
      }
      setErrorGeneral(mensajeDeError(e, "No se pudo crear la cuenta."))
    } finally {
      setEnviando(false)
    }
  }

  if (registrado) {
    return <Navigate to="/" replace />
  }

  return (
    <div>
        <h1>CREAR CUENTA</h1>
        <p className="sub">Únete a la comunidad Level-Up Gamer</p>
        <form id="registroForm" noValidate onSubmit={enviar}>
            <div className="mb-3">
            <label className="form-label" htmlFor="run">
                RUN <span className="required">*</span>
            </label>
            <input className={clase("run", "form-control")} id="run" onChange={(e) => cambiar("run")(e.target.value)}
                placeholder="Ej: 19011022K" required type="text" value={datos.run} />
            <div className="form-hint">Sin puntos ni guion. Entre 7 y 9 caracteres</div>
            {aviso("run")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="fechaNacimiento">
                Fecha de Nacimiento <span className="required">*</span>
            </label>
            <input className={clase("fechaNacimiento", "form-control")} id="fechaNacimiento"
                onChange={(e) => cambiar("fechaNacimiento")(e.target.value)} required type="date" value={datos.fechaNacimiento} />
            <div className="form-hint">Debes ser mayor de 18 años para registrarte</div>
            {aviso("fechaNacimiento")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="nombre">
                Nombre <span className="required">*</span>
            </label>
            <input className={clase("nombre", "form-control")} id="nombre" onChange={(e) => cambiar("nombre")(e.target.value)}
                placeholder="Ingresa tu nombre" required type="text" value={datos.nombre} />
            {aviso("nombre")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="apellidos">
                Apellidos <span className="required">*</span>
            </label>
            <input className={clase("apellidos", "form-control")} id="apellidos" onChange={(e) => cambiar("apellidos")(e.target.value)}
                placeholder="Ingresa tus apellidos" required type="text" value={datos.apellidos} />
            {aviso("apellidos")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="email">
                Correo electrónico <span className="required">*</span>
            </label>
            <input autoComplete="email" className={clase("email", "form-control")} id="email"
                onChange={(e) => cambiar("email")(e.target.value)} placeholder="nombre@duoc.cl" required type="email" value={datos.email} />
            <div className="form-hint">Solo se aceptan correos @duoc.cl, @profesor.duoc.cl o @gmail.com</div>
            {aviso("email")}
            {tieneDescuento && (
              <div className="discount" id="avisoDescuento">¡Con tu correo Duoc obtienes 20% de descuento de por vida!</div>
            )}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="password">
                Contraseña <span className="required">*</span>
            </label>
            <input autoComplete="new-password" className={clase("password", "form-control")} id="password"
                onChange={(e) => cambiar("password")(e.target.value)} placeholder="••••••••" required type="password" value={datos.password} />
            <div className="form-hint">Entre 6 y 72 caracteres</div>
            {aviso("password")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="confirmPassword">
                Confirmar Contraseña <span className="required">*</span>
            </label>
            <input autoComplete="new-password" className={clase("confirmPassword", "form-control")} id="confirmPassword"
                onChange={(e) => cambiar("confirmPassword")(e.target.value)} placeholder="Repite tu contraseña" required
                type="password" value={datos.confirmPassword} />
            {aviso("confirmPassword")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="region">
                Región <span className="required">*</span>
            </label>
            <select className={clase("region", "form-select")} id="region" onChange={(e) => cambiar("region")(e.target.value)}
                required value={datos.region}>
                <option value="">Selecciona una región</option>
                {REGIONES.map((region) => (
                  <option key={region} value={region}>{region}</option>
                ))}
            </select>
            {aviso("region")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="comuna">
                Comuna <span className="required">*</span>
            </label>
            <input className={clase("comuna", "form-control")} id="comuna" onChange={(e) => cambiar("comuna")(e.target.value)}
                placeholder="Ingresa tu comuna" required type="text" value={datos.comuna} />
            {aviso("comuna")}
            </div>
            <div className="mb-3">
            <label className="form-label" htmlFor="direccion">
                Dirección <span className="required">*</span>
            </label>
            <input className={clase("direccion", "form-control")} id="direccion" onChange={(e) => cambiar("direccion")(e.target.value)}
                placeholder="Calle, número, depto/casa" required type="text" value={datos.direccion} />
            {aviso("direccion")}
            </div>
            <div className="form-check mb-4">
            <input checked={terminos} className={clase("terminos", "form-check-input")} id="terminos"
                onChange={(e) => setTerminos(e.target.checked)} required type="checkbox" />
            <label className="form-check-label" htmlFor="terminos">Acepto los términos y condiciones</label>
            {aviso("terminos")}
            </div>
            <button className="btn btn-primary w-100 btn-registro" disabled={enviando} type="submit">
              {enviando ? "REGISTRANDO…" : "REGISTRAR CUENTA"}
            </button>
            {errorGeneral && (
              <div className="alert alert-danger mt-3" id="mensajeRegistro" role="alert">{errorGeneral}</div>
            )}
            <p className="login-link">
            ¿Ya tienes una cuenta?
            <Link to="/iniciarSesion"> Inicia sesión </Link>
            </p>
        </form>
        </div>
  )
}
