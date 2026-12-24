import EventNoteIcon from "@mui/icons-material/EventNote";
import GroupIcon from "@mui/icons-material/Group";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import AppShell from "../common/AppShell";
import AdminAppointments from "./AdminAppointments";
import AdminDoctors from "./AdminDoctors";
import AdminUsers from "./AdminUsers";
import AdminSupport from "./AdminSupport";

const MENU = [
  { key: "appointments", label: "Appointments", Icon: EventNoteIcon },
  { key: "users", label: "Users", Icon: GroupIcon },
  { key: "doctors", label: "Doctors", Icon: MedicalServicesIcon },
  { key: "support", label: "Support", Icon: SupportAgentIcon },
];

const PAGES = { users: AdminUsers, doctors: AdminDoctors, support: AdminSupport };

export default function AdminHome() {
  return (
    <AppShell
      menu={() => MENU}
      defaultMenu="appointments"
      title={(user) => `Hi, ${user.fullName}`}
      render={(active) => {
        const Page = PAGES[active] || AdminAppointments;
        return <Page />;
      }}
    />
  );
}
