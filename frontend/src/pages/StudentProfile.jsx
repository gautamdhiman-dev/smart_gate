import { useEffect, useState } from "react";
import {
  Mail,
  Phone,
  GraduationCap,
  BarChart3,
  CalendarCheck,
  Clock,
  ClipboardList,
  ArrowRight,
  LoaderCircle,
  QrCode
} from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { UserInfoCard } from '../components/UserInfoCard';
import { QRCodeSVG } from "qrcode.react";

const API_BASE = "http://localhost:3000/api";

const getStatusView = (status) => {
  switch (status) {
    case "present":
      return { label: "Present", valueClass: "text-green-600", isLate: false };
    case "late":
      return { label: "Present", valueClass: "text-green-600", isLate: true };
    case "absent":
      return { label: "Absent", valueClass: "text-red-600", isLate: false };
    default:
      return { label: "Not Marked", valueClass: "text-[#04204f]", isLate: false };
  }
};

const OverviewCard = ({
  icon: Icon,
  value,
  label,
  valueClass = "",
  badge,
  loading = false,
}) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-[#d6e3f5] bg-[#eaf2fd] px-3 py-5 text-center text-[#04204f]">
      <Icon size={40} fill="currentColor" stroke="#eaf2fd" strokeWidth={1.5} />

      <p className={`mt-3 text-2xl font-bold ${valueClass}`}>
        {loading ? (
          <LoaderCircle
            size={28}
            className="mx-auto animate-spin"
            aria-label="Loading"
          />
        ) : (
          value
        )}
      </p>

      {badge && !loading && (
        <span className="mt-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-700">
          {badge}
        </span>
      )}

      <p className="mt-1 text-sm font-medium">{label}</p>
    </div>
  );
};

const ActionTile = ({ icon: Icon, label, onClick, className = "" }) => (
  <button
    type="button"
    onClick={onClick}
    className={`group flex h-full flex-col rounded-xl border border-slate-200 bg-white p-4 text-left transition hover:border-[#f2b632] hover:shadow-md ${className}`}
  >
    <span className="flex h-16 w-16 items-center justify-center self-center rounded-full bg-slate-100 text-[#04204f]">
      <Icon size={32} fill="currentColor" strokeWidth={1.5} />
    </span>

    <span className="mt-auto flex items-end justify-between gap-2 pt-4">
      <span className="text-base font-semibold leading-snug text-[#04204f]">
        {label}
      </span>

      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#04204f] text-white transition group-hover:bg-[#f2b632] group-hover:text-[#04204f]">
        <ArrowRight size={18} />
      </span>
    </span>
  </button>
);

export const StudentProfile = ({ onNavigate }) => {
  const { user } = useAuth();

  const name = user?.name || "—";
  const course = user?.departmentCode || "—";
  const semester = user?.semester || "—";
  const uid = user?.barcode_id || "";

  const rollNumber = user?.rollNumber ?? user?.roll_number;

  /* ---------- Today's status (page khulte hi API se) ---------- */

  const [todayStatus, setTodayStatus] = useState("");
  const [statusLoading, setStatusLoading] = useState(true);
  const [statusError, setStatusError] = useState(false);

  useEffect(() => {
    if (!rollNumber) {
      setStatusLoading(false);
      return;
    }

    const controller = new AbortController();

    const loadTodayStatus = async () => {
      try {
        setStatusLoading(true);
        setStatusError(false);

        const response = await fetch(
          `${API_BASE}/students/${encodeURIComponent(rollNumber)}/today-status`,
          {
            method: "GET",
            credentials: "include",
            signal: controller.signal,
          }
        );

        const data = await response.json();

        if (!response.ok || !data.success) {
          throw new Error(data.message || "Unable to fetch today's status.");
        }

        setTodayStatus(String(data.status ?? "").toLowerCase());
      } catch (err) {
        if (err.name === "AbortError") return;

        console.error("Today Status Error:", err);
        setStatusError(true);
      } finally {
        if (!controller.signal.aborted) {
          setStatusLoading(false);
        }
      }
    };

    loadTodayStatus();

    return () => controller.abort();
  }, [rollNumber]);

  const statusView = getStatusView(todayStatus);

  const lateAllowance = user?.late_allowance ?? "—";

  const details = [
    { label: "Full Name", value: name },
    { label: "Roll Number", value: user?.rollNumber || "—" },
    { label: "Course", value: course },
    { label: "Semester", value: semester },
    { label: "Section", value: user?.section || "—" },
    { label: "Batch", value: user?.batch || "—" },
  ];

  return (
    <div className="grid grid-cols-1 gap-6 p-4 sm:p-6 lg:grid-cols-[minmax(0,340px)_minmax(0,1fr)] lg:items-start lg:p-8">
      <div className="flex flex-col gap-6">
        <UserInfoCard
          name={name}
          subtitle={`${course} Student`}
          details={[
            { icon: Mail, text: user?.email || "—" },
            { icon: Phone, text: user?.phone || "—" },
            { icon: GraduationCap, text: `${course} - ${semester}` },
          ]}
        />

        {/* QR code card */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 text-center shadow-sm">
          <h2 className="mb-4 flex items-center justify-center gap-2 border-b border-slate-200 pb-3 text-lg font-bold text-[#04204f]">
            <QrCode size={22} />
            My QR Code
          </h2>

          {uid ? (
            <>
              <div className="mx-auto inline-block rounded-xl border-4 border-[#f0b429] bg-white p-3">
                <QRCodeSVG
                  value={String(uid)}
                  size={180}
                  level="H"
                  fgColor="#04204f"
                  bgColor="#ffffff"
                />
              </div>
              <p className="mt-3 text-sm font-medium text-[#04204f]">Scan to verify</p>
              <p className="mt-1 break-all text-xs text-[#04204f]/60">UID: {uid}</p>
            </>
          ) : (
            <p className="py-6 text-sm text-[#04204f]/60">UID not available</p>
          )}
        </section>
      </div>

      <div className="flex flex-col gap-6">
        {/* Academic overview */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h2 className="mb-4 flex items-center gap-3 border-b border-slate-200 pb-3 text-xl font-bold text-[#04204f]">
            <BarChart3 size={26} fill="currentColor" strokeWidth={1.5} />
            My Academic Overview
          </h2>

          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
            <OverviewCard
              icon={CalendarCheck}
              value={statusError ? "—" : statusView.label}
              label="Today's Status"
              valueClass={statusError ? "text-[#04204f]" : statusView.valueClass}
              badge={!statusError && statusView.isLate ? "Late" : null}
              loading={statusLoading}
            />

            <OverviewCard
              icon={Clock}
              value={lateAllowance}
              label="Late Allowance"
            />

            <ActionTile
              icon={ClipboardList}
              label="Detailed Attendance"
              className="col-span-2 sm:col-span-1"
              onClick={() => onNavigate?.("attendance")}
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