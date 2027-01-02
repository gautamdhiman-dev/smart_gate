import { useState, useEffect } from "react";
import { useNavigate, useLocation, Navigate } from "react-router-dom";
import { Settings } from "lucide-react";

import { ResponsiveSidebar } from "../components/ResponsiveSidebar";
import { ADMIN_MENU } from "../components/Sidebar";
import { AdminProfile } from "../pages/AdminProfile";

import { AddMembers } from "../components/AddMembers";
import { AdminDashboard } from "../components/AdminDashboard";
// import { AdminSettings } from "../components/AdminSettings";
import { ManageStudents } from "../components/ManageStudents";
import { ManageTeachers } from "../components/ManageTeachers";
import { DepartmentCourses } from "../components/DepartmentCourses";
import { DepartmentStudents } from "../components/DepartmentStudents";
import { StudentAttendanceDetails } from "../components/StudentAttendanceDetails";
import { GateSettings } from "../components/GateSettings";
import { DepartmentsProvider } from "../context/DepartmentsContext";
import { GateLogs } from "../components/GateLogs";

// Page and URL mapping
const PAGE_ROUTES = {
  profile: "/admin/profile",
  addStudents: "/admin/students-bulk-upload",
  addTeachers: "/admin/teachers-bulk-upload",
  dashboard: "/admin/dashboard",
  // settings: "/admin/settings",
  students: "/admin/students",
  departmentCourses: (department) =>
    `/admin/students/courses/${encodeURIComponent(department)}`,
  departmentStudents: (department) =>
    `/admin/students/${encodeURIComponent(department)}`,
  studentAttendanceDetails: "/admin/students/details",
  teachers: "/admin/teachers",

  // Gate Settings
  gateLogs: "/admin/gate-logs",
  gateSettings: "/admin/gate-settings",
  gateSettingsCourses: (department) =>
    `/admin/gate-settings/courses/${encodeURIComponent(department)}`,
  gateSettingsDetails: (department) =>
    `/admin/gate-settings/${encodeURIComponent(department)}`,
};

// /admin/students/courses/BCA
const COURSES_ROUTE_PATTERN = /^\/admin\/students\/courses\/([^/]+)$/;

// /admin/gate-settings/courses/BCA  aur  /admin/gate-settings/BCA-AI
const GATE_COURSES_ROUTE_PATTERN = /^\/admin\/gate-settings\/courses\/([^/]+)$/;
const GATE_DETAILS_ROUTE_PATTERN = /^\/admin\/gate-settings\/([^/]+)$/;

// sessionStorage keys 
const STORAGE_KEYS = {
  department: "admin.selectedDepartment",
  student: "admin.selectedStudent",
  semester: "admin.selectedSemester",
  section: "admin.selectedSection",
  filters: "admin.appliedFilters",

  attendanceMonth: "admin.attendance.month",
};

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
    } catch(e) {
      console.log('Storage unavailable', e)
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

  const coursesMatch = location.pathname.match(COURSES_ROUTE_PATTERN);
  const courseDepartmentCode = coursesMatch
    ? decodeURIComponent(coursesMatch[1])
    : "";

  // Gate Settings screens ke codes bhi seedha URL se aate hain (refresh-safe)
  const gateCoursesMatch = location.pathname.match(GATE_COURSES_ROUTE_PATTERN);
  const gateCoursesCode = gateCoursesMatch
    ? decodeURIComponent(gateCoursesMatch[1])
    : "";

  const gateDetailsMatch = location.pathname.match(GATE_DETAILS_ROUTE_PATTERN);
  const gateDetailsCode = gateDetailsMatch
    ? decodeURIComponent(gateDetailsMatch[1])
    : "";

  const getPageFromURL = () => {
    if (COURSES_ROUTE_PATTERN.test(location.pathname)) {
      return "departmentCourses";
    }

    if (GATE_COURSES_ROUTE_PATTERN.test(location.pathname)) {
      return "gateSettingsCourses";
    }

    if (GATE_DETAILS_ROUTE_PATTERN.test(location.pathname)) {
      return "gateSettingsDetails";
    }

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
      console.log('Storage unavailable', e)
    }

    setSelectedStudent(student);
    handleNavigate("studentAttendanceDetails");
  };

  const handleBackFromStudentDetails = () => {
    try {
      sessionStorage.removeItem(STORAGE_KEYS.attendanceMonth);
    } catch(e) {
      console.log('Storage unavailable', e)
    }

    setSelectedStudent(null);

    handleNavigate(
      selectedDepartment ? "departmentStudents" : "students"
    );
  };

  const openStudentsOf = (code) => {
    setSelectedDepartment(code);

    handleNavigate("departmentStudents", { department: code });
  };

  const openCoursesOf = (code) => {
    handleNavigate("departmentCourses", { department: code });
  };

  // Gate Settings: department/course ka code hamesha explicitly pass hota hai
  const openGateCoursesOf = (code) => {
    handleNavigate("gateSettingsCourses", { department: code });
  };

  const openGateSettingsOf = (code) => {
    handleNavigate("gateSettingsDetails", { department: code });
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

      // case "settings":
      //   return (
      //     <AdminSettings
      //       onBack={() => handleNavigate("profile")}
      //     />
      //   );

      case "students":
        return (
          <ManageStudents
            // Department me courses nahi -> seedha students screen
            onDepartmentSelect={openStudentsOf}
            // Department me courses hain -> courses screen
            onCoursesSelect={openCoursesOf}
          />
        );

      case "departmentCourses":
        return (
          <DepartmentCourses
            department={courseDepartmentCode}
            onBack={() => handleNavigate("students")}
            onCourseSelect={openStudentsOf}
          />
        );

      case "departmentStudents":
        return (
          <DepartmentStudents
            department={selectedDepartment}
            onBack={() => handleNavigate("students")}
            onOpenCourses={openCoursesOf}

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
        // Student data nahi mila to list par redirect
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

      // Gate Settings:
      case "gateSettings":
        return (
          <ManageStudents
            title="Gate Settings"
            subtitle="Select a Department to manage gate settings"
            icon={Settings}
            loadStudentsOnSelect={false}
            allowManage={false}
            // Courses nahi -> seedha Gate Settings screen
            onDepartmentSelect={openGateSettingsOf}
            // Courses hain -> courses screen
            onCoursesSelect={openGateCoursesOf}
          />
        );

      case "gateLogs":
        return (
          <GateLogs/>
        )

      case "gateSettingsCourses":
        return (
          <DepartmentCourses
            department={gateCoursesCode}
            parentLabel="Gate Settings"
            subtitle="Select a Course to manage gate settings"
            loadStudentsOnSelect={false}
            allowManage={false}
            onBack={() => handleNavigate("gateSettings")}
            onCourseSelect={openGateSettingsOf}
          />
        );

      case "gateSettingsDetails":
        return (
          <GateSettings
            key={gateDetailsCode}
            department={gateDetailsCode}
            onBack={() => handleNavigate("gateSettings")}
            onOpenCourses={openGateCoursesOf}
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
    <DepartmentsProvider>
      <div className="flex min-h-[calc(100vh-88px)] flex-col bg-white sm:min-h-[calc(100vh-104px)] md:flex-row">

        <ResponsiveSidebar items={ADMIN_MENU} menuLabel="Admin Menu" />

        <main className="min-w-0 flex-1">
          {renderPage()}
        </main>

      </div>
    </DepartmentsProvider>
  );
};