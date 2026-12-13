
import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";

import { Sidebar, ADMIN_MENU } from "../components/Sidebar";
import { AdminProfile } from "../pages/AdminProfile";

import { AddMembers } from "../components/AddMembers";
import { AdminDashboard } from "../components/AdminDashboard";
import { AdminSettings } from "../components/AdminSettings";
import { ManageStudents } from "../components/ManageStudents";
import { ManageTeachers } from "../components/ManageTeachers";

// Page and URL mapping
const PAGE_ROUTES = {
  profile: "/admin/profile",
  addStudents: "/admin/students-bulk-upload",
  addTeachers: "/admin/teachers-bulk-upload",
  dashboard: "/admin/dashboard",
  settings: "/admin/settings",
  students: "/admin/manage-students",
  teachers: "/admin/manage-teachers"
};

export const AdminLayout = () => {

  const navigate = useNavigate();
  const location = useLocation();

  const getPageFromURL = () => {
    return (
      Object.keys(PAGE_ROUTES).find(
        (page) => PAGE_ROUTES[page] === location.pathname
      ) || "profile"
    );
  };

  const [activePage, setActivePage] = useState(getPageFromURL);

  // Browser Back / Forward and URL synchronization
  useEffect(() => {
    setActivePage(getPageFromURL());
  }, [location.pathname]);

  // Update state and URL together
  const handleNavigate = (page) => {

    setActivePage(page);

    const path = PAGE_ROUTES[page];

    if (path) {
      navigate(path);
    }
  };

  const renderPage = () => {

    switch (activePage) {

      case "addStudents":
        return (
          <AddMembers
            memberType="students"
            onBack={() => handleNavigate("profile")}
          />
        );

      case "addTeachers":
        return (
          <AddMembers
            memberType="teachers"
            onBack={() => handleNavigate("profile")}
          />
        );

      case "dashboard":
        return (
          <AdminDashboard
            onBack={() => handleNavigate("profile")}
          />
        );

      case "settings":
        return (
          <AdminSettings
            onBack={() => handleNavigate("profile")}
          />
        );

      case "students":
        return (
          <ManageStudents
            onBack={() => handleNavigate("profile")}
          />
        );

      case "teachers":
        return (
          <ManageTeachers
            onBack={() => handleNavigate("profile")}
          />
        );

      default:
        return (
          <AdminProfile onNavigate={handleNavigate} />
        );
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-88px)] flex-col bg-white sm:min-h-[calc(100vh-104px)] md:flex-row">

      <aside className="w-full shrink-0 md:w-64 lg:w-[270px]">
        <Sidebar items={ADMIN_MENU} />
      </aside>

      <main className="min-w-0 flex-1">
        {renderPage()}
      </main>

    </div>
  );
};
