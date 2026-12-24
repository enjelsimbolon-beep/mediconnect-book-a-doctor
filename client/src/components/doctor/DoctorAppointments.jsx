import { useState } from "react";
import { Button, Table } from "react-bootstrap";
import { Tabs } from "antd";
import useFetch from "../../utils/useFetch";
import api, { downloadFile, run } from "../../utils/api";
import { dayReached, formatDate } from "../../utils/format";
import { Loadable, Status } from "../common/States";
import PatientRecord from "./PatientRecord";

const GROUPS = [
  ["pending", "Requests", (a) => a.status === "pending", "No new requests."],
  ["approved", "Scheduled", (a) => a.status === "approved", "No scheduled appointments."],
  ["history", "History", (a) => !a.active, "No handled appointments yet."],
];

export default function DoctorAppointments() {
  const appointments = useFetch("/api/doctor/getdoctorappointments");
  const [opened, setOpened] = useState(null);
  const [busy, setBusy] = useState(false);

  const handleStatus = async (a, status) => {
    if (status === "cancelled" && !window.confirm(`Cancel the appointment with ${a.userInfo.fullName}?`)) return;
    setBusy(true);
    const res = await run(api.post("/api/doctor/handlestatus", { appointmentId: a._id, status }));
    await appointments.reload();
    setBusy(false);
    if (res && status === "completed") setOpened(res.data); // go straight to writing the visit summary
  };

  const action = (a, label, status, variant) => (
    <Button size="sm" variant={variant} disabled={busy} onClick={() => handleStatus(a, status)}>{label}</Button>
  );

  const table = (rows, empty) => (
    <Loadable {...appointments} data={appointments.data && rows} empty={empty}>
      <Table responsive hover>
        <thead><tr><th>Name</th><th>Date of appointment</th><th>Phone</th><th>Reason</th><th>Document</th><th>Status</th><th>Action</th></tr></thead>
        <tbody>
          {rows.map((a) => (
            <tr key={a._id}>
              <td>{a.userInfo.fullName}</td>
              <td>{formatDate(a.date)}</td>
              <td>{a.userInfo.phone}</td>
              <td>{a.reason || "Not given"}</td>
              <td>
                {a.document ? (
                  <Button variant="link" className="p-0 text-start" onClick={() => downloadFile(`/api/doctor/getdocumentdownload?appointId=${a._id}`, a.document.filename)}>{a.document.filename}</Button>
                ) : "No document"}
              </td>
              <td><Status value={a.status} doctor /></td>
              <td>
                <div className="d-flex gap-2">
                  {a.status === "pending" && <>{action(a, "Approve", "approved", "success")}{action(a, "Reject", "rejected", "outline-danger")}</>}
                  {a.status === "approved" && dayReached(a.date) && action(a, "Complete", "completed", "success")}
                  {a.status === "approved" && action(a, "Cancel", "cancelled", "outline-danger")}
                  {(a.active || a.status === "completed") && (
                    <Button size="sm" variant="outline-primary" onClick={() => setOpened(a)}>
                      {a.status === "completed" ? (a.visit?.summary ? "Edit summary" : "Write summary") : "Patient"}
                    </Button>
                  )}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </Table>
    </Loadable>
  );

  return (
    <>
      <h1>Appointments</h1>
      <Tabs
        items={GROUPS.map(([key, label, match, empty]) => {
          const rows = (appointments.data || []).filter(match);
          if (key !== "history") rows.reverse(); // nearest first
          return { key, label: `${label} (${rows.length})`, children: table(rows, empty) };
        })}
      />
      {opened && <PatientRecord appointment={opened} onClose={() => setOpened(null)} onSaved={() => { setOpened(null); appointments.reload(); }} />}
    </>
  );
}
