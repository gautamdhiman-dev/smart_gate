import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export const ProtectedRoute = ({ roles = [], children }) => {
  const { user, loading } = useAuth();

  if (loading) return null;

  if (!user) return <Navigate to="/login" replace />;

  const userRole = String(user.role).toUpperCase();
  const allowed = roles.map((r) => r.toUpperCase());

  if (allowed.length > 0 && !allowed.includes(userRole)) {
    return <Navigate to="/login" replace />;
  }

  return children;
};