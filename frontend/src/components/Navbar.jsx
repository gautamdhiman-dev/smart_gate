import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogIn } from "lucide-react";
import logo from "../assets/logo.png";
import { useNavigate } from "react-router-dom";

export const Navbar = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate()
  const profileRoutes = {
    HOD: "/admin/profile",
    DIRECTOR: "/admin/profile",
    teacher: "/teacher/profile",
    student: "/student/profile"
  };

  return (
    <header className="relative z-10 flex h-[88px] w-full items-center justify-between border-b-2 border-[#f2b632] bg-[#04204f] px-5 sm:h-[104px] sm:px-10 lg:px-14">

      {/* Logo */}
      <div 
        className="flex items-center gap-4 select-none cursor-pointer"
        onClick={() => navigate('/') }
      >
        <img
          src={logo}
          alt="MAIMT logo"
          className="h-12 w-auto object-contain sm:h-14"
        />
        <span className="font-serif text-2xl font-semibold tracking-wide text-white">
          MAIMT
        </span>
      </div>

      {/* Authentication */}
      {loading ? null : user ? (
        <Link
          to={profileRoutes[user.role]}
          className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#f2b632] text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
          aria-label="Go to profile"
        >
          <span className="text-lg font-bold">
            {user.name?.charAt(0).toUpperCase()}
          </span>
        </Link>
      ) : (
        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#f2b632] px-5 py-2.5 font-semibold text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
        >
          <LogIn size={18} strokeWidth={2} />
          <span>Login</span>
        </Link>
      )}

    </header>
  );
}
