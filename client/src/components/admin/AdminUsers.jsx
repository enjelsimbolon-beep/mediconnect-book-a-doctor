import { Button, Table } from "react-bootstrap";
import useFetch from "../../utils/useFetch";
import api, { run } from "../../utils/api";
import { getUserData } from "../../utils/session";
import { Loadable } from "../common/States";

export default function AdminUsers() {
  const users = useFetch("/api/admin/getallusers");
  const me = getUserData();

  const toggle = async (u) => {
    if (!u.isBlocked && !window.confirm(`Block ${u.fullName}? They will be signed out and upcoming appointments will be cancelled.`)) return;
    await run(api.post("/api/admin/blockuser", { userid: u._id, blocked: !u.isBlocked }));
    users.reload();
  };

  return (
    <>
      <h1>All users</h1>
      <Loadable {...users} empty="No users yet.">
        <Table responsive hover>
          <thead><tr><th>Name</th><th>Email</th><th>Phone</th><th>Role</th><th>Account</th><th>Action</th></tr></thead>
          <tbody>
            {users.data?.map((u) => (
              <tr key={u._id}>
                <td>{u.fullName}</td>
                <td>{u.email}</td>
                <td>{u.phone}</td>
                <td>{u.type === "admin" ? "Admin" : u.isdoctor ? "Doctor" : "Patient"}</td>
                <td>{u.isBlocked ? "Blocked" : "Active"}</td>
                <td>
                  {u._id !== me._id && (
                    <Button size="sm" variant={u.isBlocked ? "outline-success" : "outline-danger"} onClick={() => toggle(u)}>
                      {u.isBlocked ? "Unblock" : "Block"}
                    </Button>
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
