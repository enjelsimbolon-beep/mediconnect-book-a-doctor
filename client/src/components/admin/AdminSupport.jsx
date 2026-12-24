import { useState } from "react";
import { Button, Form } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { Loadable } from "../common/States";

function Ticket({ ticket, reload }) {
  const [reply, setReply] = useState("");
  const submit = async (e) => {
    e.preventDefault();
    if (await run(api.post("/api/admin/replyticket", { ticketId: ticket._id, reply }))) reload();
  };
  return (
    <article className="ticket">
      <div className="d-flex justify-content-between gap-3">
        <b>{ticket.subject}</b><span className={`status status-${ticket.status}`}>{ticket.status}</span>
      </div>
      <small className="text-secondary">{ticket.userName}, {ticket.userEmail}</small>
      <p>{ticket.message}</p>
      {ticket.reply ? <p className="reply"><b>Reply:</b> {ticket.reply}</p> : (
        <Form onSubmit={submit} className="d-flex gap-2">
          <Form.Control aria-label={`Reply to ${ticket.userName}`} placeholder="Write a reply" required maxLength={3000} value={reply} onChange={(e) => setReply(e.target.value)} />
          <Button type="submit">Reply</Button>
        </Form>
      )}
    </article>
  );
}

export default function AdminSupport() {
  const tickets = useFetch("/api/admin/tickets");
  return (
    <>
      <h1>Support and disputes</h1>
      <Loadable {...tickets} empty="No messages from users.">
        {tickets.data?.map((t) => <Ticket key={t._id} ticket={t} reload={tickets.reload} />)}
      </Loadable>
    </>
  );
}
