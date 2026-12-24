import { Button } from "react-bootstrap";
import { Tabs } from "antd";
import { useNavigate } from "react-router-dom";
import moment from "moment";
import api, { run } from "../../utils/api";

export default function Notification({ user, setUser }) {
  const navigate = useNavigate();
  const unread = user.notification || [];
  const read = user.seennotification || [];

  const send = async (url, text) => {
    const res = await run(api.post(url), text);
    if (res) setUser((u) => ({ ...u, notification: res.data.notification, seennotification: res.data.seennotification }));
  };

  const list = (items, empty) =>
    items.length ? (
      <ul className="notes">
        {[...items].reverse().map((n, i) => (
          <li key={i}>
            <button onClick={() => n.onClickPath && navigate(n.onClickPath)}>
              {n.message}
              {n.createdAt && <small>{moment(n.createdAt).fromNow()}</small>}
            </button>
          </li>
        ))}
      </ul>
    ) : <p className="text-secondary py-4">{empty}</p>;

  return (
    <>
      <h1>Notifications</h1>
      <Tabs
        items={[
          {
            key: "unread",
            label: `Unread (${unread.length})`,
            children: (
              <>
                {unread.length > 0 && (
                  <Button size="sm" variant="outline-primary" onClick={() => send("/api/user/getallnotification", "All marked as read")}>Mark all read</Button>
                )}
                {list(unread, "You have no new notifications.")}
              </>
            ),
          },
          {
            key: "read",
            label: `Read (${read.length})`,
            children: (
              <>
                {read.length > 0 && (
                  <Button
                    size="sm" variant="outline-danger"
                    onClick={() => window.confirm("Delete all notifications, including unread ones?") && send("/api/user/deleteallnotification", "Notifications deleted")}
                  >Delete all</Button>
                )}
                {list(read, "No read notifications yet.")}
              </>
            ),
          },
        ]}
      />
    </>
  );
}
