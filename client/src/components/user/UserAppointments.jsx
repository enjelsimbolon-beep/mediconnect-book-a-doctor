import { useState } from "react";
import { Button, Modal } from "react-bootstrap";
import { Link } from "react-router-dom";
import { Tabs } from "antd";
import useFetch from "../../utils/useFetch";
import api, { downloadFile, run } from "../../utils/api";
import { formatDate, formatFee, isPast } from "../../utils/format";
import { Loadable, Status } from "../common/States";
import SlotPicker from "./SlotPicker";

export default function UserAppointments({ doctorId }) {
  const appointments = useFetch("/api/user/getuserappointments");
  const [moving, setMoving] = useState(null);
  const [slot, setSlot] = useState({ date: "", time: "" });

  const all = (appointments.data || []).filter((a) => !doctorId || a.doctorId === doctorId);
  const upcoming = all.filter((a) => a.active && !isPast(a.date)).reverse(); // nearest first
  const past = all.filter((a) => !a.active || isPast(a.date));

  const cancel = async (a) => {
    if (!window.confirm(`Cancel your appointment with Dr. ${a.docName} on ${formatDate(a.date)}?`)) return;
    await run(api.post("/api/user/cancelappointment", { appointmentId: a._id }));
    appointments.reload();
  };

  const move = async () => {
    const body = { appointmentId: moving._id, date: `${slot.date} ${slot.time}` };
    if (await run(api.post("/api/user/rescheduleappointment", body))) setMoving(null);
    else setSlot({ ...slot, time: "" });
    appointments.reload();
  };

  const card = (a) => (
    <article className="visit" key={a._id}>
      <div className="visit-head">
        <div><h2>{formatDate(a.date)}</h2>Dr. {a.docName}, {a.doctorInfo.specialization}</div>
        <Status value={a.status} />
      </div>
      <p className="text-secondary mb-2">{a.doctorInfo.address}, {formatFee(a.doctorInfo.fees)}. Call the doctor: {a.doctorInfo.phone}</p>
      {a.reason && <p className="mb-2">Reason: {a.reason}</p>}
      {a.document && (
        <Button variant="link" className="p-0 mb-2" onClick={() => downloadFile(`/api/user/getdocumentdownload?docId=${a.document.id}`, a.document.filename)}>
          {a.document.filename}
        </Button>
      )}
      {a.visit?.summary && (
        <dl className="summary">
          <div><dt>Visit summary</dt><dd>{a.visit.summary}</dd></div>
          {a.visit.prescription && <div><dt>Prescription</dt><dd>{a.visit.prescription}</dd></div>}
          {a.visit.followUp && <div><dt>Follow-up</dt><dd>{a.visit.followUp}</dd></div>}
        </dl>
      )}
      {a.active && !isPast(a.date) && (
        <div className="d-flex gap-2">
          <Button size="sm" variant="outline-primary" onClick={() => { setSlot({ date: "", time: "" }); setMoving(a); }}>Reschedule</Button>
          <Button size="sm" variant="outline-danger" onClick={() => cancel(a)}>Cancel</Button>
        </div>
      )}
    </article>
  );

  return (
    <>
      <h1>{doctorId && all[0] ? `Appointments with Dr. ${all[0].docName}` : "My appointments"}</h1>
      {doctorId && <p><Link to="/userhome?menu=appointments">Show all appointments</Link></p>}
      <Tabs
        items={[
          { key: "upcoming", label: "Upcoming", children: <Loadable {...appointments} data={appointments.data && upcoming} empty="No upcoming appointments.">{upcoming.map(card)}</Loadable> },
          { key: "history", label: "History", children: <Loadable {...appointments} data={appointments.data && past} empty="No past appointments.">{past.map(card)}</Loadable> },
        ]}
      />
      <Modal show={Boolean(moving)} onHide={() => setMoving(null)} centered enforceFocus={false}>
        <Modal.Header closeButton><Modal.Title as="h2">Choose a new time</Modal.Title></Modal.Header>
        <Modal.Body>
          <p>Dr. {moving?.docName} needs to confirm the new time.</p>
          {moving && <SlotPicker doctorId={moving.doctorId} value={slot} onChange={setSlot} />}
        </Modal.Body>
        <Modal.Footer><Button disabled={!slot.time} onClick={move}>Request new time</Button></Modal.Footer>
      </Modal>
    </>
  );
}
