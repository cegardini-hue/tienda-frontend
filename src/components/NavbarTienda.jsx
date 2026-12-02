import { useState } from 'react';
import { Alert, Container, Nav, Navbar, Button } from 'react-bootstrap';
import { NavLink, useNavigate } from 'react-router-dom';
import { hasAdminRole, hasSellerRole } from '../api/authService';
import { useAuth } from '../auth/useAuth';

function NavbarTienda() {
  const navigate = useNavigate();
  const { user: usuarioSesion, logout } = useAuth();
  const [logoutError, setLogoutError] = useState('');

  async function cerrarSesion() {
    setLogoutError('');
    try {
      await logout();
    } catch {
      setLogoutError('Se cerró la sesión localmente, pero no se pudo invalidar la sesión en el servidor.');
    }
    navigate('/login');
  }

  return (
    <Navbar bg="dark" variant="dark" expand="lg" className="mb-4">
      <Container>
        <Navbar.Brand as={NavLink} to="/">
          Mi Tienda Online
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="menu-principal" />
        <Navbar.Collapse id="menu-principal">
          <Nav className="me-auto">
            <Nav.Link as={NavLink} to="/">Home</Nav.Link>
            <Nav.Link as={NavLink} to="/categorias">Categorías</Nav.Link>
            <Nav.Link as={NavLink} to="/contacto">Contacto</Nav.Link>
          </Nav>
          <Nav className="ms-auto align-items-center">
            {logoutError && <Alert variant="warning" className="mb-0 me-2 py-1">{logoutError}</Alert>}
            <Nav.Link as={NavLink} to="/carrito" className="btn btn-success text-white me-2 px-3">
              🛒 Carrito
            </Nav.Link>
            
            {usuarioSesion ? (
              <>
                <span className="text-light me-3">
                  Hola, <strong>{usuarioSesion.nombre}</strong>
                </span>
                {hasAdminRole(usuarioSesion) && (
                  <Nav.Link as={NavLink} to="/admin/productos" className="text-warning me-2">
                    Panel Admin
                  </Nav.Link>
                )}
                {hasSellerRole(usuarioSesion) && (
                  <Nav.Link as={NavLink} to="/vendedor/productos" className="text-info me-2">
                    Panel Vendedor
                  </Nav.Link>
                )}
                <Button variant="outline-danger" size="sm" onClick={cerrarSesion}>
                  Cerrar Sesión
                </Button>
              </>
            ) : (
              <>
                <Nav.Link as={NavLink} to="/login">Iniciar Sesión</Nav.Link>
                <Nav.Link as={NavLink} to="/registro">Crear Cuenta</Nav.Link>
              </>
            )}
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}

export default NavbarTienda;