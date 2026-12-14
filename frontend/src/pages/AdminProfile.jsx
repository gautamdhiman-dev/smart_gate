import { Link } from "react-router-dom";
import {
  Mail,
  Phone,
  BarChart3,
  Users,
  Presentation,
  LayoutGrid,
  Settings,
  ArrowRight,
  ShieldCheck,
  Info,
  ChevronRight,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { UserInfoCard } from '../components/UserInfoCard';

// access path for admin routes
const QUICK_STATS = [
  { label: "Add Students", to: "/admin/students-bulk-upload", icon: Users },
  { label: "Add Teachers", to: "/admin/teachers-bulk-upload", icon: Presentation },
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutGrid },
  { label: "Other Features", to: "/admin/settings", icon: Settings },
];

const SETTINGS = [
  { label: "Change Password", to: "/admin/settings/password", icon: ShieldCheck },
  { label: "Account Settings", to: "/admin/settings/account", icon: Info },
];

const ROLE_LABELS = {
  HOD: "Head of Department",
  DIRECTOR: "Director",
};

const Card = ({ className = "", children }) => (
  <section
    className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
  >
    {children}
  </section>
);

export const AdminProfile = ({ onNavigate }) => {
  const { user } = useAuth();

  const name = user?.name || "Admin";
  const role = ROLE_LABELS[String(user?.role).toUpperCase()] || "Administrator";

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:p-8">
      <UserInfoCard
        name={name}
        subtitle={role}
        details={[
          { icon: Mail, text: user?.email || "—" },
          { icon: Phone, text: user?.phone || "—" },
        ]}
      />

      <div className="flex flex-col gap-6">
        {/* Quick stats */}
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#04204f]">
            <BarChart3 size={26} fill="currentColor" strokeWidth={1.5} />
            Quick Stats
          </h2>

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {
              QUICK_STATS.map(({ label, icon: Icon }) => {

                // Label ke basis par page identify karenge
                const page = {
                  "Add Students": "addStudents",
                  "Add Teachers": "addTeachers",
                  "Dashboard": "dashboard",
                  "Other Features": "settings",
                }[label];

                return (
                  <button
                    key={label}
                    onClick={() => onNavigate(page)}
                    className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#f2b632] hover:shadow-md"
                  >
                    <span className="flex h-16 w-16 items-center justify-center self-center rounded-full bg-slate-100 text-[#04204f]">
                      <Icon size={32} fill="currentColor" strokeWidth={1.5} />
                    </span>

                    <span className="mt-4 flex items-end justify-between gap-2">
                      <span className="text-base font-semibold leading-snug text-[#04204f]">
                        {label}
                      </span>

                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#04204f] text-white transition group-hover:bg-[#f2b632] group-hover:text-[#04204f]">
                        <ArrowRight size={18} />
                      </span>
                    </span>
                  </button>
                );
              })
            }
          </div>
        </Card>

        {/* Settings */}
        <Card className="p-5">
          <h2 className="mb-3 flex items-center gap-3 text-xl font-bold text-[#04204f]">
            <Settings size={26} fill="currentColor" strokeWidth={1.5} />
            Settings
          </h2>

          <ul className="divide-y divide-slate-200 border-t border-slate-200">
            {SETTINGS.map(({ label, to, icon: Icon }) => (
              <li key={label}>
                <Link
                  to={to}
                  className="flex items-center gap-4 px-2 py-4 text-[#04204f] transition hover:bg-slate-50"
                >
                  <Icon
                    size={26}
                    fill="currentColor"
                    stroke="white"
                    className="shrink-0 text-[#04204f]"
                  />
                  <span className="flex-1 text-base font-medium">{label}</span>
                  <ChevronRight size={20} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
};