import { Table } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import { formatDate } from "../../utils/format";
import { Loadable, Status } from "../common/States";

export default function AdminAppointments() {
  const appointments = useFetch("/api/admin/getallAppointmentsAdmin");
  return (
    <>
      <h1>All appointments</h1>
      <Loadable {...appointments} empty="No appointments to show.">
        <Table responsive hover>
          <thead><tr><th>Appointment ID</th><th>User name</th><th>Doctor name</th><th>Date</th><th>Status</th></tr></thead>
          <tbody>
            {appointments.data?.map((a) => (
              <tr key={a._id}>
                <td className="mono">{a._id}</td>
                <td>{a.userInfo.fullName}</td>
                <td>Dr. {a.doctorInfo.fullName}</td>
                <td>{formatDate(a.date)}</td>
                <td><Status value={a.status} doctor /></td>
              </tr>
            ))}
          </tbody>
        </Table>
      </Loadable>
    </>
  );
}
