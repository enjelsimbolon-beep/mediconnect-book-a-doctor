import { useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { formatDate } from "../../utils/format";
import { Loadable } from "../common/States";
import { MEDICAL_LABELS } from "../user/Profile";

const FIELDS = [
  ["summary", "Visit summary", true],
  ["prescription", "Prescription", false],
  ["followUp", "Follow-up and recommendations", false],
];

// Patient record + visit summary form
export default function PatientRecord({ appointment, onClose, onSaved }) {
  const record = useFetch(`/api/doctor/patientrecord?appointId=${appointment._id}`);
  const [visit, setVisit] = useState({ summary: "", prescription: "", followUp: "", ...appointment.visit });
  const patient = record.data?.patient;
  const history = (record.data?.history || []).filter((h) => h._id !== appointment._id);

  const save = async (e) => {
    e.preventDefault();
    if (await run(api.post("/api/doctor/visitsummary", { ...visit, appointmentId: appointment._id }))) onSaved();
  };

  return (
    <Modal show onHide={onClose} size="lg" centered scrollable>
      <Modal.Header closeButton><Modal.Title as="h2">{appointment.userInfo.fullName}</Modal.Title></Modal.Header>
      <Modal.Body>
        <p>{formatDate(appointment.date)}. Reason: {appointment.reason || "not given"}</p>
        <Loadable {...record} data={patient && [patient]} empty="No record">
          <h3>Medical information</h3>
          <dl className="record">
            {Object.entries(MEDICAL_LABELS).map(([key, label]) => (
              <div key={key}><dt>{label}</dt><dd>{patient?.medical?.[key] || "Not filled in"}</dd></div>
            ))}
          </dl>
          {history.length > 0 && (
            <>
              <h3>Earlier visits with you</h3>
              {history.map((h) => (
                <div key={h._id} className="ticket"><b>{formatDate(h.date)}</b><p className="mb-0">{h.visit?.summary || "No summary written"}</p></div>
              ))}
            </>
          )}
        </Loadable>
        {appointment.status === "completed" && (
          <Form id="visit-form" onSubmit={save}>
            <h3>Notes for this visit</h3>
            {FIELDS.map(([key, label, required]) => (
              <Form.Group key={key} className="mb-3" controlId={key}>
                <Form.Label>{label}</Form.Label>
                <Form.Control as="textarea" rows={2} required={required} maxLength={4000} value={visit[key]} onChange={(e) => setVisit({ ...visit, [key]: e.target.value })} />
              </Form.Group>
            ))}
          </Form>
        )}
      </Modal.Body>
      <Modal.Footer>
        <Button variant="outline-secondary" onClick={onClose}>Close</Button>
        {appointment.status === "completed" && <Button type="submit" form="visit-form">Save and share</Button>}
      </Modal.Footer>
    </Modal>
  );
}
