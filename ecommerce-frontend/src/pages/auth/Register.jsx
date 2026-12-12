import { Link, useNavigate, useSearchParams } from "react-router"
import Swal from "sweetalert2"
import UserForm from "../../components/user-form/UserForm"
import { registerUser } from "../../services/user.service"
import { mensajeDeError } from "../../services/api"
import { useUser } from "../../context/useUser"
import "./Auth.css"

function Register() {
  const navigate = useNavigate()
  const { login } = useUser()

  // Si venimos del carrito, la URL trae ?redirect=/products (a dónde volver después)
  const [searchParams] = useSearchParams()
  const redirect = searchParams.get("redirect") || "/"

  // Recibe los datos ya validados desde UserForm.
  // Devuelve true si se guardó bien y false si hubo un error.
  async function registrarUsuario(data) {
    try {
      // 1. Creamos la cuenta en nuestro backend -> POST /api/users
      await registerUser(data)
    } catch (error) {
      // Mensaje para el cliente (ej: "Ese email ya está registrado")
      Swal.fire({
        icon: "error",
        title: "No se pudo crear la cuenta",
        text: mensajeDeError(error, "Revisá los datos e intentá de nuevo."),
      })
      return false
    }

    // 2. Iniciamos sesión automáticamente con el mismo email y contraseña,
    //    así no tiene que escribirlos de nuevo
    const user = await login({ email: data.Email, password: data.password })

    // 3. Volvemos a donde estaba (por ejemplo, al carrito para terminar la compra)
    navigate(user ? redirect : "/login")
    return true
  }

  return (
    <section className="auth-page">
      <div className="auth-card">
        <h1 className="auth-titulo">Crear cuenta</h1>
        <p className="auth-subtitulo">
          Registrate para hacer tus pedidos más rápido.
        </p>

        <UserForm onSubmit={registrarUsuario} textoBoton="Registrarme" />

        <p className="auth-link">
          ¿Ya tenés cuenta?{" "}
          <Link to={`/login?redirect=${encodeURIComponent(redirect)}`}>Iniciá sesión</Link>
        </p>
      </div>
    </section>
  )
}

export default Register
