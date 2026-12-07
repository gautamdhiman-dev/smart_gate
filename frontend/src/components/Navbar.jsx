import { Link } from "react-router-dom";
import logo from "../assets/logo.png";

export default function Navbar() {
  return (
    <header className="relative z-10 flex h-[88px] w-full items-center justify-between border-b-2 border-[#f2b632] bg-[#04204f] px-5 sm:h-[104px] sm:px-10 lg:px-14">
      {/* Logo + Name */}
      <div className="flex items-center gap-4">
        <img src={logo} alt="MAIMT logo" className="h-12 w-auto object-contain sm:h-14" />
        <span className="font-serif text-2xl font-semibold tracking-wide text-white">
          MAIMT
        </span>
      </div>

      {/* Login Button */}
      <Link
        to="/login"
        aria-label="Go to login"
        className="inline-flex min-h-11 items-center gap-2 rounded-lg border-2 border-[#f2b632] px-4 py-2 text-sm font-semibold text-white transition-colors duration-200 hover:bg-[#f2b632] hover:text-[#04204f] focus:outline-none focus:ring-2 focus:ring-[#f2b632] focus:ring-offset-2 focus:ring-offset-[#04204f] sm:min-h-[52px] sm:px-6 sm:text-base"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5"
          aria-hidden="true"
        >
          <path d="M15 3h4a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2h-4" />
          <polyline points="10 17 15 12 10 7" />
          <line x1="15" y1="12" x2="3" y2="12" />
        </svg>
        Login
      </Link>
    </header>
  );
}