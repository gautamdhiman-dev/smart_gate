import {
  Mail,
  Phone,
  GraduationCap,
  BarChart3,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  CalendarRange,
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { Sidebar, STUDENT_MENU } from '../components/Sidebar';
import { UserInfoCard } from '../components/UserInfoCard';

const STATUS_COLOR = {
  Present: "text-green-600",
  Absent: "text-red-600",
};

const OverviewCard = ({ icon: Icon, value, label, valueClass = "" }) => (
  <div className="flex flex-col items-center justify-center rounded-xl border border-[#d6e3f5] bg-[#eaf2fd] px-3 py-5 text-center text-[#04204f]">
    <Icon size={40} fill="currentColor" stroke="#eaf2fd" strokeWidth={1.5} />
    <p className={`mt-3 text-2xl font-bold ${valueClass}`}>{value}</p>
    <p className="mt-1 text-sm font-medium">{label}</p>
  </div>
);

const ProfileContent = () => {
  const { user } = useAuth();

  const name = user?.name || "—";
  const course = user?.course || "—";
  const year = user?.year || "—";

  const attendance = user?.attendance || {};
  const todayStatus = attendance.todayStatus || "Not marked";
  const percentage =
    attendance.percentage != null ? `${attendance.percentage}%` : "—";
  const monthValue =
    attendance.monthPresent != null && attendance.monthTotal != null
      ? `${attendance.monthPresent}/${attendance.monthTotal}`
      : "—";

  const details = [
    { label: "Full Name", value: name },
    { label: "Roll Number", value: user?.rollNumber || "—" },
    { label: "Course", value: course },
    { label: "Year", value: year },
    { label: "Section", value: user?.section || "—" },
    { label: "Batch", value: user?.batch || "—" },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:p-8">
      <UserInfoCard
        name={name}
        subtitle={`${course} Student`}
        details={[
          { icon: Mail, text: user?.email || "—" },
          { icon: Phone, text: user?.phone || "—" },
          { icon: GraduationCap, text: `${course} - ${year}` },
        ]}
      />

      <div className="flex flex-col gap-6">
        {/* Academic overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-3 text-xl font-bold text-[#04204f]">
            <BarChart3 size={26} fill="currentColor" strokeWidth={1.5} />
            My Academic Overview
          </h2>

          <div className="grid grid-cols-2 gap-4 xl:grid-cols-4">
            <OverviewCard icon={BookOpen} value={year} label="Current Year" />
            <OverviewCard
              icon={CalendarCheck}
              value={todayStatus}
              label="Today's Status"
              valueClass={STATUS_COLOR[todayStatus] || "text-[#04204f]"}
            />
            <OverviewCard
              icon={CalendarDays}
              value={percentage}
              label="Attendance"
            />
            <OverviewCard
              icon={CalendarRange}
              value={monthValue}
              label="This Month (days present)"
            />
          </div>
        </section>

        {/* My details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-3 flex items-center gap-3 border-b border-slate-200 pb-3 text-xl font-bold text-[#04204f]">
            <GraduationCap size={28} fill="currentColor" strokeWidth={1.5} />
            My Details
          </h2>

          <dl className="divide-y divide-slate-200 text-[#04204f]">
            {details.map(({ label, value }) => (
              <div
                key={label}
                className="grid grid-cols-[130px_1fr] gap-4 px-2 py-3.5 sm:grid-cols-[minmax(0,260px)_1fr]"
              >
                <dt className="text-base text-[#04204f]/70">{label}</dt>
                <dd className="text-base font-medium">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      </div>
    </div>
  );
};

export const StudentProfile = () => {
  return (
    <div className="flex min-h-[calc(100vh-88px)] flex-col bg-white sm:min-h-[calc(100vh-104px)] md:flex-row">
      <aside className="w-full shrink-0 md:w-64 lg:w-[270px]">
        <Sidebar items={STUDENT_MENU} />
      </aside>

      <main className="min-w-0 flex-1">
        <ProfileContent />
      </main>
    </div>
  );
};