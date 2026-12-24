import { useState } from "react";
import { Button, Table } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { formatFee } from "../../utils/format";
import { Loadable, Status } from "../common/States";

export default function AdminDoctors() {
  const doctors = useFetch("/api/admin/getalldoctors");
  const [busy, setBusy] = useState("");

  const change = async (doctor, action) => {
    if (
      action === "getreject" && doctor.status === "approved" &&
      !window.confirm(`Remove Dr. ${doctor.fullName} from the platform? Upcoming appointments will be cancelled.`)
    ) return;
    setBusy(doctor._id);
    await run(api.post(`/api/admin/${action}`, { doctorId: doctor._id, userid: doctor.userId }));
    await doctors.reload();
    setBusy("");
  };

  return (
    <>
      <h1>All doctors</h1>
      <Loadable {...doctors} empty="No doctor applications yet.">
        <Table responsive hover>
          <thead><tr><th>Name</th><th>Contact</th><th>Specialization</th><th>Address</th><th>Fees</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {doctors.data?.map((d) => (
              <tr key={d._id}>
                <td>{d.fullName}</td>
                <td>{d.email}<br />{d.phone}</td>
                <td>{d.specialization}<br />{d.experience} years</td>
                <td>{d.address}</td>
                <td>{formatFee(d.fees)}</td>
                <td><Status value={d.status} doctor /></td>
                <td className="text-nowrap">
                  {d.status !== "approved" && (
                    <Button size="sm" variant="outline-success" className="me-2" disabled={busy === d._id} onClick={() => change(d, "getapprove")}>Approve</Button>
                  )}
                  {d.status !== "rejected" && (
                    <Button size="sm" variant="outline-danger" disabled={busy === d._id} onClick={() => change(d, "getreject")}>Reject</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Loadable>
    </>
  );
}
