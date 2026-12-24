import { useState } from "react";
import { Button, Form, Modal } from "react-bootstrap";
import { Link } from "react-router-dom";
import api, { run } from "../../utils/api";
import { DAYS, formatFee } from "../../utils/format";
import SlotPicker from "./SlotPicker";

// One doctor card with its booking dialog
export default function DoctorList({ doctor, initialDate, onBooked }) {
  const [show, setShow] = useState(false);
  const [slot, setSlot] = useState({ date: "", time: "" });
  const [reason, setReason] = useState("");
  const [documentFile, setDocumentFile] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleShow = () => {
    setSlot({ date: initialDate || "", time: "" });
    setReason("");
    setDocumentFile(null);
    setShow(true);
  };

  const handleBook = async (e) => {
    e.preventDefault();
    setBusy(true);
    const formData = new FormData();
    formData.append("doctorId", doctor._id);
    formData.append("date", `${slot.date} ${slot.time}`);
    formData.append("reason", reason);
    if (documentFile) formData.append("image", documentFile);
    const ok = await run(api.post("/api/user/getappointment", formData));
    setBusy(false);
    if (ok) {
      setShow(false);
      onBooked();
    } else setSlot({ ...slot, time: "" });
  };

  return (
    <article className="doctor-card">
      <div className="d-flex gap-3 align-items-center mb-3">
        <span className="avatar">{doctor.fullName[0]}</span>
        <div><h2>Dr. {doctor.fullName}</h2><span>{doctor.specialization}</span></div>
      </div>
      <dl>
        <div><dt>Address</dt><dd>{doctor.address}</dd></div>
        <div><dt>Phone</dt><dd>{doctor.phone}</dd></div>
        <div><dt>Experience</dt><dd>{doctor.experience} years</dd></div>
        <div><dt>Hours</dt><dd>{doctor.timings.join(" to ")}<br />{doctor.workDays.map((d) => DAYS[d]).join(", ")}</dd></div>
        <div><dt>Fees</dt><dd>{formatFee(doctor.fees)}</dd></div>
      </dl>
      <div className="d-flex gap-2 mt-auto">
        <Button className="flex-grow-1" onClick={handleShow}>Book Now</Button>
        <Link className="btn btn-outline-primary" to={`/userappointments/${doctor._id}`}>History</Link>
      </div>

      <Modal show={show} onHide={() => setShow(false)} centered enforceFocus={false}>
        <Form onSubmit={handleBook}>
          <Modal.Header closeButton><Modal.Title as="h2">Booking appointment</Modal.Title></Modal.Header>
          <Modal.Body>
            <p><b>Dr. {doctor.fullName}</b><br />{doctor.specialization}, {formatFee(doctor.fees)}<br />{doctor.address}</p>
            <SlotPicker doctorId={doctor._id} workDays={doctor.workDays} value={slot} onChange={setSlot} />
            <Form.Group className="my-3" controlId="reason">
              <Form.Label>Reason for visit</Form.Label>
              <Form.Control as="textarea" rows={2} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} />
            </Form.Group>
            <Form.Group controlId="document">
              <Form.Label>Document (optional)</Form.Label>
              <Form.Control type="file" accept=".pdf,.jpg,.jpeg,.png,.doc,.docx" onChange={(e) => setDocumentFile(e.target.files[0])} />
              <Form.Text>Medical record or insurance. PDF, image or Word, up to 5 MB.</Form.Text>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="outline-secondary" onClick={() => setShow(false)}>Close</Button>
            <Button type="submit" disabled={busy || !slot.time}>{busy ? "Booking..." : "Book"}</Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </article>
  );
}
