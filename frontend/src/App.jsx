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
import { ToastContainer, Slide } from "react-toastify";
import {
  CircleCheck,
  CircleX,
  TriangleAlert,
  Info
} from "lucide-react";
import "react-toastify/dist/ReactToastify.css";

function App() {

  return (
    <>
      <ToastContainer
        position="top-right"
        autoClose={3000}
        theme="light"
        transition={Slide}
        newestOnTop
        closeOnClick
        pauseOnHover
        draggable
        className="!w-[380px] !max-w-[90vw]"
        toastClassName="!bg-[#f8f9fb] !text-[#04204f] !border-2 !border-[#f2b632] !rounded-xl !shadow-lg !min-h-[64px] !px-4 !py-3"
        bodyClassName="!m-0 !p-0 !text-[15px] !font-medium"
        progressClassName="!bg-[#f2b632] !h-[3px]"
        // style={{ top: "20%" }}
        icon={({ type }) => {
          switch (type) {
            case "success":
              return <CircleCheck className="text-green-600" size={26} />;
            case "error":
              return <CircleX className="text-red-600" size={26} />;
            case "warning":
              return <TriangleAlert className="text-amber-600" size={26} />;
            default:
              return <Info className="text-[#04204f]" size={26} />;
          }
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