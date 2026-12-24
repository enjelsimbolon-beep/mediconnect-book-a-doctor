import { useState } from "react";
import { Button, Container, Form } from "react-bootstrap";
import { Link, Navigate, useNavigate } from "react-router-dom";
import PublicNav from "./PublicNav";
import api, { run } from "../../utils/api";
import { getUserData, homePath, saveSession } from "../../utils/session";

export default function Login() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ email: "", password: "" });
  const [busy, setBusy] = useState(false);
  const current = getUserData();
  if (current && !busy) return <Navigate to={homePath(current)} replace />;

  const handleChange = (e) => setUser({ ...user, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const res = await run(api.post("/api/user/login", user), "Login successful");
    if (res) {
      saveSession(res.token, res.userData);
      navigate(homePath(res.userData));
    } else setBusy(false);
  };

  return (
    <>
      <PublicNav />
      <Container as="main" className="auth">
        <Form className="auth-card" onSubmit={handleSubmit}>
          <h1>Sign in to your account</h1>
          <Form.Group className="mb-3" controlId="email">
            <Form.Label>Email</Form.Label>
            <Form.Control name="email" type="email" autoComplete="email" required value={user.email} onChange={handleChange} />
          </Form.Group>
          <Form.Group className="mb-4" controlId="password">
            <Form.Label>Password</Form.Label>
            <Form.Control name="password" type="password" autoComplete="current-password" required value={user.password} onChange={handleChange} />
          </Form.Group>
          <Button type="submit" variant="warning" className="w-100" disabled={busy}>
            {busy ? "Signing in..." : "Login"}
          </Button>
          <p className="mt-3 mb-0">Don't have an account? <Link to="/register">Register here</Link></p>
        </Form>
      </Container>
    </>
  );
}
