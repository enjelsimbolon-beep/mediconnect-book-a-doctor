import { Container, Nav, Navbar } from "react-bootstrap";
import { Link, NavLink } from "react-router-dom";
import Logo from "./Logo";

export default function PublicNav() {
  return (
    <Navbar expand="sm" className="public-nav">
      <Container>
        <Navbar.Brand as={Link} to="/"><Logo /></Navbar.Brand>
        <Navbar.Toggle aria-controls="public-menu" />
        <Navbar.Collapse id="public-menu">
          <Nav className="ms-auto align-items-sm-center gap-sm-2">
            <Nav.Link as={NavLink} to="/" end>Home</Nav.Link>
            <Nav.Link as={NavLink} to="/login">Login</Nav.Link>
            <Link to="/register" className="btn btn-warning">Register</Link>
          </Nav>
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
