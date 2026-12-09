import { Routes, Route } from "react-router-dom";
import { Navbar } from "./components/Navbar";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { ForgotPass } from "./pages/ForgotPass";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminProfile } from "./pages/AdminProfile";
import { TeacherProfile } from "./pages/TeacherProfile";
import { StudentProfile } from "./pages/StudentProfile";

function App() {

  return (
    <>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPass />} />

        <Route
          path="/admin/profile"
          element={
            <ProtectedRoute roles={["HOD", "DIRECTOR"]}>
              <AdminProfile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/teacher/profile"
          element={
            <ProtectedRoute roles={["TEACHER"]}>
              <TeacherProfile />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/profile"
          element={
            <ProtectedRoute roles={["STUDENT"]}>
              <StudentProfile />
            </ProtectedRoute>
          }
        />
      </Routes>
    </>
  );
}

export default App