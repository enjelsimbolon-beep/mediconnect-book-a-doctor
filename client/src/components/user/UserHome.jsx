import { useParams } from "react-router-dom";
import { Alert } from "react-bootstrap";
import HomeIcon from "@mui/icons-material/Home";
import EventNoteIcon from "@mui/icons-material/EventNote";
import FolderIcon from "@mui/icons-material/Folder";
import PersonIcon from "@mui/icons-material/Person";
import MedicalServicesIcon from "@mui/icons-material/MedicalServices";
import ScheduleIcon from "@mui/icons-material/Schedule";
import SupportAgentIcon from "@mui/icons-material/SupportAgent";
import AppShell from "../common/AppShell";
import Support from "../common/Support";
import FindDoctors from "./FindDoctors";
import UserAppointments from "./UserAppointments";
import ApplyDoctor from "./ApplyDoctor";
import AddDocs from "./AddDocs";
import Profile from "./Profile";
import DoctorAppointments from "../doctor/DoctorAppointments";
import DoctorProfile from "../doctor/DoctorProfile";

const support = { key: "support", label: "Support", Icon: SupportAgentIcon };
const PATIENT = [
  { key: "home", label: "Find a doctor", Icon: HomeIcon },
  { key: "appointments", label: "Appointments", Icon: EventNoteIcon },
  { key: "documents", label: "Documents", Icon: FolderIcon },
  { key: "profile", label: "My profile", Icon: PersonIcon },
  { key: "applydoctor", label: "Apply doctor", Icon: MedicalServicesIcon },
  support,
];
const DOCTOR = [
  { key: "appointments", label: "Appointments", Icon: EventNoteIcon },
  { key: "schedule", label: "Schedule and profile", Icon: ScheduleIcon },
  { key: "mybookings", label: "My own visits", Icon: PersonIcon }, // earlier bookings made as a patient
  support,
];

export default function UserHome() {
  const { doctorId } = useParams();
  return (
    <AppShell
      menu={(user) => (user.isdoctor ? DOCTOR : PATIENT)}
      defaultMenu={(user) => (user.isdoctor ? "appointments" : "home")}
      forcedMenu={doctorId && "appointments"}
      title={(user) => (user.isdoctor ? `Dr. ${user.fullName}` : user.fullName)}
      render={(active, user, refreshUser, open) => {
        if (active === "support") return <Support />;
        if (user.isdoctor && active === "mybookings") return <UserAppointments />;
        if (user.isdoctor) return active === "schedule" ? <DoctorProfile refreshUser={refreshUser} /> : <DoctorAppointments />;
        switch (active) {
          case "appointments": return <UserAppointments doctorId={doctorId} />;
          case "documents": return <AddDocs />;
          case "profile": return <Profile user={user} refreshUser={refreshUser} />;
          case "applydoctor": return <ApplyDoctor user={user} refreshUser={refreshUser} />;
          default: return (
            <>
              {user.doctor?.status === "pending" && <Alert variant="info">Your doctor application is being reviewed by an admin.</Alert>}
              <FindDoctors onBooked={() => { refreshUser(); open("appointments"); }} />
            </>
          );
        }
      }}
    />
  );
}
