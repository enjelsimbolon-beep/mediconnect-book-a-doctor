import { useEffect, useState } from "react";
import { Button, Container, Form } from "react-bootstrap";
import { Link, useNavigate } from "react-router-dom";
import PublicNav from "./PublicNav";
import api, { run } from "../../utils/api";

const FIELDS = [
  ["fullName", "Full name", "text", "name"],
  ["email", "Email", "email", "email"],
  ["password", "Password", "password", "new-password"],
  ["phone", "Phone", "tel", "tel"],
];

export default function Register() {
  const navigate = useNavigate();
  const [user, setUser] = useState({ fullName: "", email: "", password: "", phone: "", type: "user", adminCode: "" });
  const [codeRequired, setCodeRequired] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get("/api/user/config").then(({ data }) => setCodeRequired(data.data.adminCodeRequired)).catch(() => {});
  }, []);

  const handleChange = (e) => setUser({ ...user, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setBusy(true);
    const ok = await run(api.post("/api/user/register", user), "Account created, please log in");
    setBusy(false);
    if (ok) navigate("/login");
  };

  return (
    <>
      <PublicNav />
      <Container as="main" className="auth">
        <Form className="auth-card" onSubmit={handleSubmit}>
          <h1>Create your account</h1>
          {FIELDS.map(([name, label, type, auto]) => (
            <Form.Group className="mb-3" controlId={name} key={name}>
              <Form.Label>{label}</Form.Label>
              <Form.Control
                name={name} type={type} autoComplete={auto} required value={user[name]} onChange={handleChange}
                minLength={name === "password" ? 8 : undefined}
              />
              {name === "password" && <Form.Text>At least 8 characters</Form.Text>}
            </Form.Group>
          ))}
          <fieldset className="mb-3">
            <legend className="form-label">Register as</legend>
            {[["user", "User"], ["admin", "Admin"]].map(([value, label]) => (
              <Form.Check
                inline key={value} type="radio" id={`type-${value}`} name="type" value={value} label={label}
                checked={user.type === value} onChange={handleChange}
              />
            ))}
          </fieldset>
          {codeRequired && user.type === "admin" && (
            <Form.Group className="mb-3" controlId="adminCode">
              <Form.Label>Admin code</Form.Label>
              <Form.Control name="adminCode" type="password" required value={user.adminCode} onChange={handleChange} />
            </Form.Group>
          )}
          <Button type="submit" variant="warning" className="w-100" disabled={busy}>
            {busy ? "Creating account..." : "Register"}
          </Button>
          <p className="mt-3 mb-0">Have an account? <Link to="/login">Login here</Link></p>
        </Form>
      </Container>
    </>
  );
}
