import logo from '../../image/logo.png';
import carrito from '../../image/carro.png';
import user from '../../image/user.webp';
import { Link } from 'react-router-dom';
import { cerrarSesion, useSesion } from '../../js/sesion';



interface NavbarProps {
  vcarrito?: number;
  placeholder?: string;
}

export const Navbar = ({ placeholder = "Buscar" }: NavbarProps) => {
  const sesion = useSesion();
  const esAdministrador = sesion?.rol === "administrador";
  const esVendedor = sesion?.rol === "vendedor";

  const menuUsuario = (
    <div className="dropdown">
      <img alt="" className="btn-primary" id="user" src={user} />
      <ul className="dropdown-menu">
        {sesion ? (
          <>
            <li>
              <Link to={"/perfil"}>Perfil</Link>
            </li>
            <li>
              <Link to={"/iniciarSesion"} onClick={cerrarSesion}>Cerrar sesión</Link>
            </li>
          </>
        ) : (
          <>
            <li>
              <Link to={"/IniciarSesion"}>Iniciar Sesion</Link>
            </li>
            <li>
              <Link to={"/registro"}>Registro</Link>
            </li>
            <li>
              <Link to={"/perfil"}>Perfil</Link>
            </li>
          </>
        )}
      </ul>
    </div>
  );

  // El vendedor solo ve lo suyo: productos y pedidos (nada de la tienda).
  if (esVendedor) {
    return (
      <nav className="navbar" id="navbar">
        <div className="logo">
          <img src={logo} alt='Logo Empresa'/>
        </div>
        <div className="links" id="nav-links">
          <Link className="link" to={'/vendedor'}>Productos</Link>
          <Link className="link" to={'/pedidos'}>Pedidos</Link>
        </div>
        <div className="dropes">
          {menuUsuario}
        </div>
      </nav>
    );
  }

  return (
      <nav className="navbar" id="navbar">
        <div className="logo">
          <img src={logo} alt='Logo Empresa'/>
        </div>
        <div className="links" id="nav-links">
          <Link className="link" to={'/'}>Home</Link>
          <li className="dropdown">
            <Link className="drop" to="#">
              Categorias
            </Link>
            <ul className="dropdown-menu">
              <li>
                <Link to={'/consolas'}>Consolas</Link>
              </li>
              <li>
                <Link to={'/accesorios'}>Accesorios</Link>
              </li>
              <li>
                <Link to={'/computadores'}>Computadores Gamer</Link>
              </li>
              <li>
                <Link to={'/sillas'}>Sillas Gamer</Link>
              </li>
              <li>
                <Link to={'/juegosMesa'}>Juegos de mesa</Link>
              </li>
              <li>
                <Link to={'/merch'}>Merch</Link>
              </li>
            </ul>
          </li>
          <Link className="link" to={"/eventos"}>Eventos</Link>
          <Link className="link" to={"/tecnico"}>Servicio Tecnico</Link>
          {esAdministrador && (
            <>
              <Link className="link" to={"/Admin"}>Administración</Link>
              <Link className="link" to={"/pedidos"}>Pedidos</Link>
            </>
          )}
        </div>
          <div className="search-container">
          <input className="buscar" type="text" placeholder={placeholder} />
          <button className="btn-buscar">Buscar</button>
          </div>

        <div className="dropes">

            <Link to={'/Carro'}>
            <img alt="" className="btn-primary" id="user" src={carrito} />
            <ul className="dropdown-menu">
            </ul>
            </Link>
          {menuUsuario}
        </div>
    </nav>
  )
}
