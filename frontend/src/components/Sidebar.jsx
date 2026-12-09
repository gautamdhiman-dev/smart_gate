import { useState } from "react";
import { NavLink, useLocation, useNavigate } from "react-router-dom";
import {
  User,
  BarChart3,
  Users,
  DoorOpen,
  Settings,
  LogOut,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";

/*
  Admin menu. Change the `to` paths to match your routes.
  An item with `children` becomes an expandable group (the chevron rotates).
*/
export const ADMIN_MENU = [
  { label: "Profile", to: "/admin/profile", icon: User },
  { label: "Dashboard", to: "/admin/dashboard", icon: BarChart3 },
  {
    label: "Manage Users",
    icon: Users,
    children: [
      { label: "Students", to: "/admin/students" },
      { label: "Teachers", to: "/admin/teachers" },
    ],
  },
  {
    label: "Smart Gate",
    icon: DoorOpen,
    children: [
      { label: "Gate Logs", to: "/admin/smart-gate/logs" },
      { label: "Gate Settings", to: "/admin/smart-gate/settings" },
    ],
  },
  { label: "Settings", to: "/admin/settings", icon: Settings },
];

const itemBase =
  "flex w-full items-center gap-4 rounded-xl px-4 py-3.5 text-left text-[15px] font-medium transition-colors";

/*
  Props:
  - items:      menu array (defaults to ADMIN_MENU)
  - showLogout: show the Logout button (default true)
  - className:  extra classes for the outer wrapper
*/
export const Sidebar = ({
  items = ADMIN_MENU,
  showLogout = true,
  className = "",
}) => {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  // Open the group that contains the current page
  const [openGroup, setOpenGroup] = useState(() => {
    const active = items.find((item) =>
      item.children?.some((child) => pathname.startsWith(child.to))
    );
    return active ? active.label : null;
  });

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div
      className={`relative flex h-full flex-col overflow-hidden bg-[#04204f] ${className}`}
    >
      <nav className="flex flex-col gap-1.5 p-3 pt-6">
        {items.map(({ label, to, icon: Icon, children }) => {
          /* Single link */
          if (!children) {
            return (
              <NavLink
                key={label}
                to={to}
                className={({ isActive }) =>
                  `${itemBase} ${
                    isActive
                      ? "bg-[#f2b632] font-semibold text-[#04204f]"
                      : "text-white hover:bg-white/10"
                  }`
                }
              >
                <Icon size={22} fill="currentColor" strokeWidth={1.5} />
                <span>{label}</span>
              </NavLink>
            );
          }

          /* Expandable group */
          const isOpen = openGroup === label;
          return (
            <div key={label}>
              <button
                type="button"
                onClick={() => setOpenGroup(isOpen ? null : label)}
                aria-expanded={isOpen}
                className={`${itemBase} text-white hover:bg-white/10`}
              >
                <Icon size={22} fill="currentColor" strokeWidth={1.5} />
                <span className="flex-1">{label}</span>
                <ChevronRight
                  size={18}
                  className={`transition-transform ${isOpen ? "rotate-90" : ""}`}
                />
              </button>

              {isOpen && (
                <div className="ml-6 mt-1 flex flex-col gap-1 border-l border-white/20 pl-4">
                  {children.map((child) => (
                    <NavLink
                      key={child.to}
                      to={child.to}
                      className={({ isActive }) =>
                        `rounded-lg px-3 py-2.5 text-sm transition-colors ${
                          isActive
                            ? "bg-[#f2b632] font-semibold text-[#04204f]"
                            : "text-white/80 hover:bg-white/10 hover:text-white"
                        }`
                      }
                    >
                      {child.label}
                    </NavLink>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {showLogout && (
          <button
            type="button"
            onClick={handleLogout}
            className={`${itemBase} text-white hover:bg-white/10`}
          >
            <LogOut size={22} strokeWidth={2} />
            <span>Logout</span>
          </button>
        )}
      </nav>

      {/* Bottom wave decoration */}
      <svg
        aria-hidden="true"
        viewBox="0 0 260 120"
        preserveAspectRatio="none"
        className="pointer-events-none absolute bottom-0 left-0 h-28 w-full"
      >
        <path d="M0 40 Q 120 20 260 55 L260 120 L0 120 Z" fill="#f2b632" />
        <path d="M0 55 Q 120 38 260 70 L260 120 L0 120 Z" fill="#04204f" />
      </svg>
    </div>
  );
};