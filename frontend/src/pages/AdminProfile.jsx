import { Link } from "react-router-dom";
import {
  User,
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
import { Sidebar } from "../components/Sidebar";

// routes to match with path
const QUICK_STATS = [
  { label: "Add Students", to: "/admin/students/add", icon: Users },
  { label: "Add Teachers", to: "/admin/teachers/add", icon: Presentation },
  { label: "Dashboard", to: "/admin/dashboard", icon: LayoutGrid },
  { label: "Other Features", to: "/admin/settings", icon: Settings },
];

const SETTINGS = [
  { label: "Change Password", to: "/admin/settings/password", icon: ShieldCheck },
  { label: "Account Settings", to: "/admin/settings/account", icon: Info },
];

const Card = ({ className = "", children }) => (
  <section
    className={`rounded-2xl border border-slate-200 bg-white shadow-sm ${className}`}
  >
    {children}
  </section>
);


const ProfileContent = () => {
  const { user } = useAuth();

  const name = user?.name || "Admin";
  const role = user?.role || "Super Administrator";
  const email = user?.email || "—";
  const phone = user?.phone || "—";

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:p-8">
      {/* Profile card */}
      <Card className="p-6">
        <div className="flex flex-col items-center">
          <div className="flex h-44 w-44 items-center justify-center rounded-full border-[6px] border-[#f2b632] bg-[#04204f]">
            <User
              size={96}
              fill="white"
              strokeWidth={0}
              className="text-white"
              aria-hidden="true"
            />
          </div>

          <h1 className="mt-5 text-2xl font-bold text-[#04204f]">{name}</h1>
          <p className="mt-1 text-base font-medium text-[#04204f]">{role}</p>
        </div>

        <hr className="my-5 border-slate-200" />

        <ul className="space-y-3 px-2 text-[#04204f]">
          <li className="flex items-center gap-4">
            <Mail
              size={22}
              fill="currentColor"
              stroke="white"
              className="shrink-0"
            />
            <span className="break-all text-base">{email}</span>
          </li>
          <li className="flex items-center gap-4">
            <Phone
              size={22}
              fill="currentColor"
              strokeWidth={0}
              className="shrink-0"
            />
            <span className="text-base">{phone}</span>
          </li>
        </ul>
      </Card>

      <div className="flex flex-col gap-6">
        {/* Quick stats */}
        <Card className="p-5">
          <h2 className="mb-4 flex items-center gap-3 text-xl font-bold text-[#04204f]">
            <BarChart3 size={26} fill="currentColor" strokeWidth={1.5} />
            Quick Stats
          </h2>

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            {QUICK_STATS.map(({ label, to, icon: Icon }) => (
              <Link
                key={label}
                to={to}
                className="group flex flex-col rounded-xl border border-slate-200 bg-white p-4 transition hover:border-[#f2b632] hover:shadow-md"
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
              </Link>
            ))}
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


export const AdminProfile = () => {
  return (
    <div className="flex min-h-[calc(100vh-88px)] flex-col bg-white sm:min-h-[calc(100vh-104px)] md:flex-row">
      <aside className="w-full shrink-0 md:w-64 lg:w-[270px]">
        <Sidebar />
      </aside>

      <main className="min-w-0 flex-1">
        <ProfileContent />
      </main>
    </div>
  );
};