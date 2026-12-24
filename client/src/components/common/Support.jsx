import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { Loadable } from "./States";

export default function Support() {
  const tickets = useFetch("/api/user/support");
  const [form, setForm] = useState({ subject: "", message: "" });
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    if (await run(api.post("/api/user/support", form))) {
      setForm({ subject: "", message: "" });
      tickets.reload();
    }
    setBusy(false);
  };

  return (
    <>
      <h1>Contact support</h1>
      <p className="text-secondary">For an emergency, call your local emergency number instead.</p>
      <Form onSubmit={submit} className="narrow mb-5">
        <Form.Group className="mb-3" controlId="subject">
          <Form.Label>Subject</Form.Label>
          <Form.Control required maxLength={150} value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} />
        </Form.Group>
        <Form.Group className="mb-3" controlId="message">
          <Form.Label>Message</Form.Label>
          <Form.Control as="textarea" rows={4} required maxLength={3000} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} />
        </Form.Group>
        <Button type="submit" disabled={busy}>Send message</Button>
      </Form>
      <h2>Your messages</h2>
      <Loadable {...tickets} empty="You have not contacted support yet.">
        {tickets.data?.map((t) => (
          <article className="ticket" key={t._id}>
            <div className="d-flex justify-content-between gap-3"><b>{t.subject}</b><span className={`status status-${t.status}`}>{t.status}</span></div>
            <p>{t.message}</p>
            {t.reply && <p className="reply"><b>Support:</b> {t.reply}</p>}
          </article>
        ))}
      </Loadable>
    </>
  );
}
