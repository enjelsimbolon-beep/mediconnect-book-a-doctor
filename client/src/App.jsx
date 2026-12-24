import { Navigate, Route, Routes } from "react-router-dom";
import Home from "./components/common/Home";
import Login from "./components/common/Login";
import Register from "./components/common/Register";
import PrivateRoute from "./components/common/PrivateRoute";
import AdminHome from "./components/admin/AdminHome";
import UserHome from "./components/user/UserHome";

export default function App() {
  return (
    <div className="app">
      <div className="app-content">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/adminhome" element={<PrivateRoute type="admin"><AdminHome /></PrivateRoute>} />
          <Route path="/userhome" element={<PrivateRoute type="user"><UserHome /></PrivateRoute>} />
          <Route
            path="/userappointments/:doctorId"
            element={<PrivateRoute type="user"><UserHome /></PrivateRoute>}
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <footer className="app-footer">&copy; {new Date().getFullYear()} MediConnect</footer>
    </div>
  );
}
