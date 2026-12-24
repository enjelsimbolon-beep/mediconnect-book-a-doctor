import { Navigate } from "react-router-dom";
import { getUserData, homePath } from "../../utils/session";

// Guards a page: user must be logged in and have the right account type
export default function PrivateRoute({ type, children }) {
  const user = getUserData();
  if (!user) return <Navigate to="/login" replace />;
  if (user.type !== type) return <Navigate to={homePath(user)} replace />;
  return children;
}
