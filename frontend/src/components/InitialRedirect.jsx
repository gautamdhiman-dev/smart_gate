import { useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ROUTE_PATHS = {
    DIRECTOR: "/admin/profile",
    HOD: "/admin/profile",
    TEACHER: "/teacher/profile",
    STUDENT: "/student/profile",
}

export const InitialRedirect = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const hasChecked = useRef(false);

  useEffect(() => {
    if (loading || hasChecked.current) return;
    hasChecked.current = true;

    if (user && location.pathname === "/") {
      navigate(ROUTE_PATHS[user.role], { replace: true });
    }
  }, [loading]);

  return null;
}