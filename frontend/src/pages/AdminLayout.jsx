import { useState, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";

import { Sidebar, ADMIN_MENU } from "../components/Sidebar";
import { AdminProfile } from "../pages/AdminProfile";

import { AddMembers } from "../components/AddMembers";
import { AdminDashboard } from "../components/AdminDashboard";
import { AdminSettings } from "../components/AdminSettings";
import { ManageStudents } from "../components/ManageStudents";
import { ManageTeachers } from "../components/ManageTeachers";
import { DepartmentStudents } from "../components/DepartmentStudents";
import { StudentAttendanceDetails } from "../components/StudentAttendanceDetails";

// Page and URL mapping
const PAGE_ROUTES = {
  profile: "/admin/profile",
  addStudents: "/admin/students-bulk-upload",
  addTeachers: "/admin/teachers-bulk-upload",
  dashboard: "/admin/dashboard",
  settings: "/admin/settings",
  students: "/admin/students",
  departmentStudents: (department) =>
    `/admin/students/${encodeURIComponent(department)}`,
  studentAttendanceDetails: "/admin/students/details",
  teachers: "/admin/teachers",
};

// sessionStorage keys (tab band hone par apne aap clear ho jaate hain)
const STORAGE_KEYS = {
  department: "admin.selectedDepartment",
  student: "admin.selectedStudent",
  semester: "admin.selectedSemester",
  section: "admin.selectedSection",
  filters: "admin.appliedFilters",
  // StudentAttendanceDetails isi key me selected month save karta hai
  attendanceMonth: "admin.attendance.month",
};

// to store data in sessionStorage
const usePersistedState = (key, initialValue) => {
  const [value, setValue] = useState(() => {
    try {
      const saved = sessionStorage.getItem(key);

      return saved !== null ? JSON.parse(saved) : initialValue;
    } catch {
      return initialValue;
    }
  });

  useEffect(() => {
    try {
      if (value === null || value === undefined) {
        sessionStorage.removeItem(key);
      } else {
        sessionStorage.setItem(key, JSON.stringify(value));
      }
    } catch {
      // storage unavailable
    }
  }, [key, value]);

  return [value, setValue];
};

export const AdminLayout = () => {

  const navigate = useNavigate();
  const location = useLocation();

  const [selectedDepartment, setSelectedDepartment] = usePersistedState(
    STORAGE_KEYS.department,
    ""
  );
  const [selectedStudent, setSelectedStudent] = usePersistedState(
    STORAGE_KEYS.student,
    null
  );
  const [selectedSemester, setSelectedSemester] = usePersistedState(
    STORAGE_KEYS.semester,
    ""
  );
  const [selectedSection, setSelectedSection] = usePersistedState(
    STORAGE_KEYS.section,
    ""
  );
  const [appliedFilters, setAppliedFilters] = usePersistedState(
    STORAGE_KEYS.filters,
    { semester: "", section: "" }
  );

  const getPageFromURL = () => {
    const departmentMatch = location.pathname.match(
      /^\/admin\/students\/([^/]+)$/
    );

    if (departmentMatch && departmentMatch[1] !== "details") {
      return "departmentStudents";
    }

    return (
      Object.keys(PAGE_ROUTES).find(
        (page) =>
          typeof PAGE_ROUTES[page] === "string" &&
          PAGE_ROUTES[page] === location.pathname
      ) || "profile"
    );
  };

  const [activePage, setActivePage] = useState(getPageFromURL);

  // Browser Back / Forward and URL synchronization
  useEffect(() => {
    const departmentMatch = location.pathname.match(
      /^\/admin\/students\/([^/]+)$/
    );

    if (departmentMatch && departmentMatch[1] !== "details") {
      setSelectedDepartment(decodeURIComponent(departmentMatch[1]));
    }

    setActivePage(getPageFromURL());
  }, [location.pathname]);

  // Update state and URL together
  const handleNavigate = (page, params = {}) => {
    setActivePage(page);

    let path = PAGE_ROUTES[page];

    if (typeof path === "function") {
      path = path(params.department ?? selectedDepartment);
    }

    if (path) {
      navigate(path);
    }
  };

  // Student select hone par purana month / data clear karke naya student set karo
  const handleStudentSelect = (student) => {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.attendanceMonth);
    } catch(e) {
      console.log('Session storage unavailable ', e)
    }

    setSelectedStudent(student);
    handleNavigate("studentAttendanceDetails");
  };

  // "Back to Students" par saved student + month clear hoga
  const handleBackFromStudentDetails = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.attendanceMonth);
    } catch(e) {
      console.log('Session storage unavailable ', e)
    }

    setSelectedStudent(null);

    handleNavigate(
      selectedDepartment ? "departmentStudents" : "students"
    );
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
            onDepartmentSelect={(department) => {
              setSelectedDepartment(department);

              handleNavigate("departmentStudents", {
                department,
              });
            }}
          />
        );

      case "departmentStudents":
        return (
          <DepartmentStudents
            department={selectedDepartment}
            onBack={() => handleNavigate("students")}

            // Filter states
            selectedSemester={selectedSemester}
            setSelectedSemester={setSelectedSemester}

            selectedSection={selectedSection}
            setSelectedSection={setSelectedSection}

            appliedFilters={appliedFilters}
            setAppliedFilters={setAppliedFilters}

            onStudentSelect={handleStudentSelect}
          />
        );

      case "studentAttendanceDetails":
        // Student data nahi mila (e.g. URL direct kholi gayi) to list par bhej do
        if (!selectedStudent) {
          return (
            <Navigate
              to={
                selectedDepartment
                  ? PAGE_ROUTES.departmentStudents(selectedDepartment)
                  : PAGE_ROUTES.students
              }
              replace
            />
          );
        }

        return (
          <StudentAttendanceDetails
            key={selectedStudent.roll_number}
            student={selectedStudent}
            onBack={handleBackFromStudentDetails}
            onStudentUpdate={setSelectedStudent}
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