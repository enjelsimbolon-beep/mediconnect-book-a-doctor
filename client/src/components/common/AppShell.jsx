import { useCallback, useEffect, useState } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Badge from "@mui/material/Badge";
import IconButton from "@mui/material/IconButton";
import NotificationsIcon from "@mui/icons-material/Notifications";
import LogoutIcon from "@mui/icons-material/Logout";
import Logo from "./Logo";
import Notification from "./Notification";
import api from "../../utils/api";
import { clearSession, getUserData } from "../../utils/session";

// Dashboard frame: sidebar, header with notification bell, and page content.
// The active menu is kept in the URL (?menu=...) so it survives a page reload.
export default function AppShell({ menu, render, defaultMenu, forcedMenu, title }) {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const [user, setUser] = useState(getUserData());
  const active = forcedMenu || params.get("menu") || (typeof defaultMenu === "function" ? defaultMenu(user) : defaultMenu);

  const refreshUser = useCallback(async () => {
    try {
      const { data } = await api.post("/api/user/getuserdata");
      setUser(data.data);
      localStorage.setItem("userData", JSON.stringify(data.data));
    } catch { /* expired session is handled in api.js */ }
  }, []);

  // User data refreshes on menu change and every 30 seconds (notifications, doctor status)
  useEffect(() => {
    refreshUser();
    const timer = setInterval(refreshUser, 30000);
    return () => clearInterval(timer);
  }, [refreshUser, active]);

  const open = (key) => navigate(`${user.type === "admin" ? "/adminhome" : "/userhome"}?menu=${key}`);
  const logout = () => {
    clearSession();
    navigate("/");
  };
  const unread = user.notification?.length || 0;

  return (
    <div className="shell">
      <aside className="sidebar">
        <Logo />
        <nav aria-label="Main menu">
          {menu(user).map(({ key, label, Icon }) => (
            <button key={key} className={active === key ? "active" : ""} aria-current={active === key ? "page" : undefined} onClick={() => open(key)}>
              <Icon fontSize="small" /> {label}
            </button>
          ))}
          <button onClick={logout}><LogoutIcon fontSize="small" /> Logout</button>
        </nav>
      </aside>
      <div className="main">
        <header className="topbar">
          <span className="who">{title(user)}</span>
          <IconButton aria-label={`Notifications, ${unread} unread`} onClick={() => open("notifications")}>
            <Badge badgeContent={unread} color="error"><NotificationsIcon /></Badge>
          </IconButton>
        </header>
        <main className="panel">
          {active === "notifications" ? <Notification user={user} setUser={setUser} /> : render(active, user, refreshUser, open)}
        </main>
      </div>
    </div>
  );
}
