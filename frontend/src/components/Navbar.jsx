import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { LogIn, ScanLine } from "lucide-react";
import logo from "../assets/logo.png";
import { QRScannerModal } from "./QRScannerModal";

// HOD and Director have access to scan
const SCANNER_ROLES = ["HOD", "DIRECTOR"];

// "Exit" dabane par is route pe jayega, isko apne hisaab se badal lena
const SCANNER_EXIT_ROUTE = "/admin/profile";

export const Navbar = () => {
  const { user, loading } = useAuth();
  const navigate = useNavigate();
  const [scannerOpen, setScannerOpen] = useState(false);

  const profileRoutes = {
    HOD: "/admin/profile",
    DIRECTOR: "/admin/profile",
    TEACHER: "/teacher/profile",
    STUDENT: "/student/profile",
  };

  const canScan = SCANNER_ROLES.includes(String(user?.role).toUpperCase());

  return (
    // sticky top-0: scroll karne par navbar upar chipka rehta hai.
    // z-50 mobile ke overlay (z-55) aur drawer (z-60) se neeche hai, taaki wo navbar ko dhak sakein.
    <header className="sticky top-0 z-50 flex h-[88px] w-full items-center justify-between border-b-2 border-[#f2b632] bg-[#04204f] px-5 sm:h-[104px] sm:px-10 lg:px-14">
      {/* Logo */}
      <div
        className="flex cursor-pointer select-none items-center gap-4"
        onClick={() => navigate("/")}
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
        <div className="flex items-center gap-3">
          {/* QR scanner: sirf HOD / DIRECTOR ko dikhega */}
          {canScan && (
            <button
              type="button"
              onClick={() => setScannerOpen(true)}
              className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#f2b632] text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
              aria-label="Open QR scanner"
              title="Scan student QR"
            >
              <ScanLine size={20} strokeWidth={2} />
            </button>
          )}

          <Link
            to={profileRoutes[user.role]}
            className="flex h-11 w-11 items-center justify-center rounded-full border-2 border-[#f2b632] text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
            aria-label="Go to profile"
          >
            <span className="text-lg font-bold">
              {user.name?.charAt(0).toUpperCase()}
            </span>
          </Link>
        </div>
      ) : (
        <Link
          to="/login"
          className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-[#f2b632] px-5 py-2.5 font-semibold text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
        >
          <LogIn size={18} strokeWidth={2} />
          <span>Login</span>
        </Link>
      )}

      {/* Modal ko sirf allowed role ke liye render karte hain */}
      {canScan && (
        <QRScannerModal
          open={scannerOpen}
          onClose={() => setScannerOpen(false)}
          onExit={() => navigate(SCANNER_EXIT_ROUTE)}
        />
      )}
    </header>
  );
};