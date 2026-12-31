import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { STUDENT_MENU } from "../components/Sidebar";
import { ResponsiveSidebar } from "../components/ResponsiveSidebar";
import { StudentProfile } from "../pages/StudentProfile";
import { StudentAttendanceDetails } from "../components/StudentAttendanceDetails";
import { useAuth } from "../context/AuthContext";

const API_BASE = "http://localhost:3000/api";

const PAGE_ROUTES = {
  profile: "/student/profile",
  attendance: "/student/attendance",
};

const toStudent = (user) =>
  user
    ? {
        ...user,
        roll_number: user.roll_number ?? user.rollNumber,
        department_code: user.department_code ?? user.departmentCode,
      }
    : null;

export const StudentLayout = () => {

  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();

  const getPageFromURL = () =>
    Object.keys(PAGE_ROUTES).find(
      (page) => PAGE_ROUTES[page] === location.pathname
    ) || "profile";

  const [activePage, setActivePage] = useState(getPageFromURL);

  useEffect(() => {
    setActivePage(getPageFromURL());
  }, [location.pathname]);

  const handleNavigate = (page) => {
    setActivePage(page);

    const path = PAGE_ROUTES[page];

    if (path) {
      navigate(path);
    }
  };

  const [student, setStudent] = useState(() => toStudent(user));

  useEffect(() => {
    setStudent(toStudent(user));

    const rollNumber = user?.rollNumber ?? user?.roll_number;

    if (!rollNumber) return;

    const controller = new AbortController();

    const loadStudent = async () => {
      try {
        const response = await fetch(
          `${API_BASE}/students/${encodeURIComponent(rollNumber)}`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to fetch student details.");
        }

        setStudent({ ...toStudent(user), ...data.student });
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Student Details Error:", err);
      }
    };

    loadStudent();

    return () => controller.abort();
  }, [user]);

  const renderPage = () => {

    switch (activePage) {

      case "attendance":
        if (!student) {
          return (
            <div className="p-10 text-center text-sm font-semibold text-[#04204f]">
              Loading...
            </div>
          );
        }

        return (
          <StudentAttendanceDetails
            student={student}
            backLabel="Back to Profile"
            onBack={() => handleNavigate("profile")}
          />
        );

      default:
        return <StudentProfile onNavigate={handleNavigate} />;
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-88px)] flex-col bg-white sm:min-h-[calc(100vh-104px)] md:flex-row">

      <ResponsiveSidebar items={STUDENT_MENU} menuLabel="Student Menu" />

      <main className="min-w-0 flex-1">
        {renderPage()}
      </main>

    </div>
  );
};