import { Routes, Route } from "react-router-dom";
import { InitialRedirect } from "./components/InitialRedirect";
import { Navbar } from "./components/Navbar";
import { Landing } from "./pages/Landing";
import { Login } from "./pages/Login";
import { ForgotPass } from "./pages/ForgotPass";
import { ProtectedRoute } from "./components/ProtectedRoute";
import { AdminLayout } from "./pages/AdminLayout";
import { TeacherProfile } from "./pages/TeacherProfile";
import { StudentProfile } from "./pages/StudentProfile";
import { StudentsProvider } from "./context/StudentsContext";
import { ToastContainer } from "react-toastify";

function App() {

  return (
    <>
      <ToastContainer
        position="top-center"
        style={{
          top: "30%",
          left: "60%",
        }}
      />
      <Navbar />
      <InitialRedirect />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/login" element={<Login />} />
        <Route path="/forgot-password" element={<ForgotPass />} />

        <Route
          path="/admin/*"
          element={
            <ProtectedRoute roles={["HOD", "DIRECTOR"]}>
              <StudentsProvider>
                <AdminLayout />
              </StudentsProvider>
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