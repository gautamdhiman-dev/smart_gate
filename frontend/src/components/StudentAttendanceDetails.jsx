import { useEffect, useMemo, useState } from "react";
import {
    ArrowLeft,
    UserRound,
    GraduationCap,
    Mail,
    Phone,
    MapPin,
    CalendarDays,
    ChevronLeft,
    ChevronRight,
    Clock,
    CheckCircle2,
    XCircle,
    Percent,
    UserCheck,
    ClipboardList,
    Pencil,
    Check,
    X,
    LoaderCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import { useAuth } from "../context/AuthContext";
import { ConfirmDialog } from "./DepartmentDialogs";

const API_BASE = "http://localhost:3000/api";

const MONTH_STORAGE_KEY = "admin.attendance.month";

const MONTH_NAMES = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const STATUS_STYLES = {
    present: "bg-green-50 text-green-700",
    late: "bg-amber-50 text-amber-700",
    absent: "bg-red-50 text-red-600",
    not_allowed: "bg-red-50 text-red-600",
};

const STATUS_LABELS = {
    present: "Present",
    late: "Late",
    absent: "Absent",
    not_allowed: "Not Allowed",
};


// "2026-11-30T18:30:00.000Z" -> "2026-12-01" (IST)
const toISTDate = (isoString) => {
    const date = new Date(isoString);

    if (Number.isNaN(date.getTime())) return "";

    return date.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
};

// "2026-12-01" -> "01 Dec 2026"
const formatDisplayDate = (dateString) => {
    if (!dateString) return "—";

    const [y, m, d] = dateString.split("-");

    return `${d} ${MONTH_NAMES[Number(m) - 1]} ${y}`;
};

// "09:15:00" -> "09:15 AM"
const formatTime = (time) => {
    if (!time) return "—";

    const [h, m] = time.split(":");
    const hours = Number(h);
    const period = hours >= 12 ? "PM" : "AM";
    const hours12 = hours % 12 === 0 ? 12 : hours % 12;

    return `${String(hours12).padStart(2, "0")}:${m} ${period}`;
};

// Local date as YYYY-MM-DD
const formatDate = (date) => {
    const y = date.getFullYear();
    const m = String(date.getMonth() + 1).padStart(2, "0");
    const d = String(date.getDate()).padStart(2, "0");

    return `${y}-${m}-${d}`;
};

const getInitialMonth = (rollNumber) => {
    try {
        const saved = JSON.parse(sessionStorage.getItem(MONTH_STORAGE_KEY));

        if (
            saved &&
            saved.roll === rollNumber &&
            /^\d{4}-\d{2}$/.test(saved.month)
        ) {
            const [y, m] = saved.month.split("-").map(Number);

            return new Date(y, m - 1, 1);
        }
    } catch(e) {
       console.log("Error ", e);
    }

    return new Date();
};


const LoadingState = ({ text = "Loading attendance...", minHeight = "min-h-[100px]" }) => (
    <div className={`flex ${minHeight} items-center justify-center gap-2 text-sm text-[#04204f]`}>
        <LoaderCircle size={20} className="animate-spin" />
        <span className="font-semibold">{text}</span>
    </div>
);

const ErrorState = ({ message, onRetry, minHeight = "min-h-[100px]" }) => (
    <div className={`flex ${minHeight} flex-col items-center justify-center text-center`}>
        <XCircle size={26} className="mb-2 text-red-400" />

        <p className="text-xs font-semibold text-red-600 sm:text-sm">
            {message}
        </p>

        <button
            type="button"
            onClick={onRetry}
            className="mt-2 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-bold text-[#04204f] transition hover:bg-slate-50"
        >
            Try again
        </button>
    </div>
);


export const StudentAttendanceDetails = ({
    student,
    onBack,
    onStudentUpdate,
}) => {
    const { user } = useAuth();
    const isAdmin = user?.role?.toLowerCase() === "HOD" || "DIRECTOR";

    const rollNumber = student?.roll_number;

    /* ---------- Month state (restored after refresh) ---------- */

    const [currentMonth, setCurrentMonth] = useState(() =>
        getInitialMonth(rollNumber)
    );

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();
    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

    const monthName = currentMonth.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
    });

    const today = new Date();
    const isCurrentMonth =
        year === today.getFullYear() && month === today.getMonth();

    // to store Selected month in sessionStorage
    useEffect(() => {
        if (!rollNumber) return;

        try {
            sessionStorage.setItem(
                MONTH_STORAGE_KEY,
                JSON.stringify({ roll: rollNumber, month: monthKey })
            );
        } catch(e) {
            console.log('Error occur ', e)
        }
    }, [rollNumber, monthKey]);

    // Attendance API

    const [attendanceData, setAttendanceData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!rollNumber) return;

        const controller = new AbortController();

        const loadAttendance = async () => {
            try {
                setLoading(true);
                setError(null);
                setAttendanceData(null);

                const response = await fetch(
                    `${API_BASE}/students/${encodeURIComponent(rollNumber)}/attendance?month=${monthKey}`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal,
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to fetch attendance."
                    );
                }

                setAttendanceData(data);
            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Attendance Error:", err);
                setError(err.message || "Something went wrong.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadAttendance();

        // Fast month change par purani request cancel ho jaye
        return () => controller.abort();
    }, [rollNumber, monthKey, reloadKey]);

    const retry = () => setReloadKey((key) => key + 1);

    /* ---------- Derived data ---------- */

    const records = useMemo(() => {
        const list = attendanceData?.attendance ?? [];

        return list
            .map((item) => ({
                date: toISTDate(item.attendance_date),
                status: (item.status || "").toLowerCase(),
                entryTime: item.entry_time,
            }))
            .filter((item) => item.date.startsWith(monthKey))
            .sort((a, b) => a.date.localeCompare(b.date));
    }, [attendanceData, monthKey]);

    const lateRecords = useMemo(
        () =>
            records.filter(
                (record) =>
                    record.status === "late" || record.status === "not_allowed"
            ),
        [records]
    );

    const attendanceMap = useMemo(() => {
        const map = {};

        records.forEach((record) => {
            map[record.date] = record.status;
        });

        return map;
    }, [records]);

    const countByStatus = (status) =>
        records.filter((record) => record.status === status).length;

    const summary = attendanceData?.summary;

    const presentDays = summary?.present ?? countByStatus("present");
    const lateDays = summary?.late ?? countByStatus("late");
    const absentDays = summary?.absent ?? countByStatus("absent");
    
    const totalDays = presentDays + lateDays + absentDays;

    const attendanceRate =
        totalDays > 0
            ? (((presentDays + lateDays) / totalDays) * 100).toFixed(1)
            : null;

    const hasSummary = Boolean(attendanceData);

    /* ---------- Calendar ---------- */

    const firstDay = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const calendarDays = [
        ...Array(firstDay).fill(null),
        ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
    ];

    const changeMonth = (direction) => {
        setCurrentMonth(new Date(year, month + direction, 1));
    };

    const getCalendarStyle = (day) => {
        if (!day) return "border-transparent";

        const date = formatDate(new Date(year, month, day));
        const status = attendanceMap[date];

        if (status === "present") {
            return "border-green-200 bg-green-100 text-green-700";
        }

        if (status === "late") {
            return "border-amber-200 bg-amber-100 text-amber-700";
        }

        if (status === "absent" || status === "not_allowed") {
            return "border-red-200 bg-red-100 text-red-600";
        }

        if (date > formatDate(new Date())) {
            return "border-slate-100 bg-slate-50 text-slate-300";
        }

        return "border-slate-100 bg-slate-50 text-slate-400";
    };

    /* ---------- Admin: Late allowed count ---------- */
    
    const lateAllowedCount = student?.late_allowance;

    const [isEditingLate, setIsEditingLate] = useState(false);
    const [lateDraft, setLateDraft] = useState("");
    const [savingLate, setSavingLate] = useState(false);

    const startEditingLate = () => {
        setLateDraft(String(lateAllowedCount ?? 0));
        setIsEditingLate(true);
    };

    const cancelEditingLate = () => {
        setIsEditingLate(false);
        setLateDraft("");
    };

    const saveLateAllowed = async () => {
        const value = Number(lateDraft);

        if (lateDraft.trim() === "" || !Number.isInteger(value) || value < 0) {
            toast.warning("Please enter a valid whole number (0 or more).");
            return;
        }

        if (value === lateAllowedCount) {
            cancelEditingLate();
            return;
        }

        try {
            setSavingLate(true);

            const response = await fetch(
                `${API_BASE}/students/${encodeURIComponent(rollNumber)}/late-allowance`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ lateCount: value }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update late allowed count."
                );
            }

            // Parent ka student update karo (sessionStorage me bhi save ho jayega)
            onStudentUpdate?.({ ...student, late_allowance: value });

            toast.success("Late allowed count updated.");
            cancelEditingLate();
        } catch (err) {
            console.error("Late Allowed Update Error:", err);
            toast.error(err.message || "Something went wrong.");
        } finally {
            setSavingLate(false);
        }
    };

    /* ---------- Admin: Account status (Active / Inactive) ---------- */

    const [savingStatus, setSavingStatus] = useState(false);
    const [showStatusConfirm, setShowStatusConfirm] = useState(false);

    const toggleActiveStatus = async () => {
        try {
            setSavingStatus(true);

            const response = await fetch(
                `${API_BASE}/students/${encodeURIComponent(rollNumber)}/toggle-status`,
                {
                    method: "PATCH",
                    credentials: "include",
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update account status."
                );
            }

            // Naya status backend batata hai (agar nahi bheja to current ka ulta)
            const newStatus =
                typeof data.is_active === "boolean"
                    ? data.is_active
                    : !student.is_active;

            // Parent ka student update karo (sessionStorage me bhi save ho jayega)
            onStudentUpdate?.({ ...student, is_active: newStatus });

            toast.success(
                `Account ${newStatus ? "activated" : "deactivated"}.`
            );
        } catch (err) {
            console.error("Account Status Update Error:", err);
            toast.error(err.message || "Something went wrong.");
        } finally {
            setSavingStatus(false);
            setShowStatusConfirm(false);
        }
    };

    /* ---------- Summary cards ---------- */

    const summaryCards = [
        {
            label: "Present Days",
            value: hasSummary ? presentDays : "—",
            icon: CheckCircle2,
            color: "text-green-700",
            bg: "bg-green-50",
            border: "border-green-100",
        },
        {
            label: "Absent Days",
            value: hasSummary ? absentDays : "—",
            icon: XCircle,
            color: "text-red-600",
            bg: "bg-red-50",
            border: "border-red-100",
        },
        {
            label: "Late Entries",
            value: hasSummary ? lateDays : "—",
            icon: Clock,
            color: "text-amber-600",
            bg: "bg-amber-50",
            border: "border-amber-100",
        },
        {
            label: "Attendance Rate",
            value: attendanceRate !== null ? `${attendanceRate}%` : "—",
            icon: Percent,
            color: "text-[#04204f]",
            bg: "bg-blue-50",
            border: "border-blue-100",
        },
    ];

    return (
        <div className="min-h-full w-full bg-white px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">

            {/* Page Heading */}
            <div className="mb-4">
                <button
                    type="button"
                    onClick={onBack}
                    className="mb-2 flex items-center gap-2 text-sm font-semibold text-[#04204f] transition hover:text-[#d99b00]"
                >
                    <ArrowLeft size={17} />
                    Back to Students
                </button>

                <h1 className="text-xl font-bold text-[#04204f] sm:text-2xl">
                    Student Attendance Details
                </h1>
            </div>

            {/* 1. Student Information */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

                <div className="mb-4 flex items-center gap-2">
                    <UserRound size={20} className="text-[#04204f]" />

                    <h2 className="text-base font-bold text-[#04204f]">
                        Student Information
                    </h2>
                </div>

                <div className="grid grid-cols-1 gap-5 xl:grid-cols-[220px_minmax(0,1fr)]">

                    {/* Student Profile */}
                    <div className="flex items-center gap-3 border-b border-slate-100 pb-4 xl:border-b-0 xl:border-r xl:pb-0 xl:pr-5">
                        <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border-[3px] border-[#f2b632] bg-[#04204f]">
                            <UserRound size={29} className="text-white" />
                        </div>

                        <div className="min-w-0">
                            <h3 className="truncate text-base font-bold text-[#04204f]">
                                {student?.name || "—"}
                            </h3>

                            <span className="mt-1 inline-block rounded-full bg-[#04204f] px-3 py-1 text-xs font-semibold text-white">
                                {student?.roll_number || "—"}
                            </span>
                        </div>
                    </div>

                    {/* Student Details */}
                    <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">

                        {/* Department */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <GraduationCap size={15} />
                                <span className="text-xs">Department</span>
                            </div>

                            <p className="text-sm font-semibold text-[#04204f]">
                                {student?.department_code || "—"}
                            </p>
                        </div>

                        {/* Semester */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <CalendarDays size={15} />
                                <span className="text-xs">Semester</span>
                            </div>

                            <p className="text-sm font-semibold text-[#04204f]">
                                {student?.semester
                                    ? `Semester ${student.semester}`
                                    : "—"}
                            </p>
                        </div>

                        {/* Section */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <UserRound size={15} />
                                <span className="text-xs">Section</span>
                            </div>

                            <p className="text-sm font-semibold text-[#04204f]">
                                {student?.section
                                    ? `Section ${student.section}`
                                    : "—"}
                            </p>
                        </div>

                        {/* Email */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <Mail size={15} />
                                <span className="text-xs">Email</span>
                            </div>

                            <p className="break-all text-sm font-semibold text-[#04204f]">
                                {student?.email || "—"}
                            </p>
                        </div>

                        {/* Phone */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <Phone size={15} />
                                <span className="text-xs">Phone</span>
                            </div>

                            <p className="text-sm font-semibold text-[#04204f]">
                                {student?.phone || "—"}
                            </p>
                        </div>

                        {/* Distance */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <MapPin size={15} />
                                <span className="text-xs">Distance from College</span>
                            </div>

                            <p className="text-sm font-semibold text-[#04204f]">
                                {student?.distance_from_college_km
                                    ? `${student.distance_from_college_km} km`
                                    : "—"}
                            </p>
                        </div>

                        {/* Account Status */}
                        <div className="min-w-0">
                            <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                <UserCheck size={15} />
                                <span className="text-xs">Account Status</span>
                            </div>

                            {student?.is_active === undefined ? (
                                <span className="text-sm text-slate-400">—</span>
                            ) : (
                                <div className="flex flex-wrap items-center gap-2">
                                    <span
                                        className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${student.is_active
                                            ? "bg-green-50 text-green-700"
                                            : "bg-red-50 text-red-600"
                                            }`}
                                    >
                                        {student.is_active ? "Active" : "Inactive"}
                                    </span>

                                    {isAdmin && (
                                        <button
                                            type="button"
                                            onClick={() =>
                                                student.is_active
                                                    ? setShowStatusConfirm(true)
                                                    : toggleActiveStatus()
                                            }
                                            disabled={savingStatus}
                                            className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-bold text-[#04204f] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                        >
                                            {savingStatus && (
                                                <LoaderCircle size={12} className="animate-spin" />
                                            )}
                                            {student.is_active ? "Deactivate" : "Activate"}
                                        </button>
                                    )}
                                </div>
                            )}
                        </div>

                    </div>
                </div>
            </div>

            {/* Admin Only: Late Allowed Count */}
            {isAdmin && (
                <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Clock size={20} className="text-[#04204f]" />

                            <h2 className="text-base font-bold text-[#04204f]">
                                Late Entry Allowance
                            </h2>
                        </div>

                        <span className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-600">
                            Admin only
                        </span>
                    </div>

                    <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">

                        <div className="min-w-0">
                            <p className="text-sm font-semibold text-[#04204f]">
                                Late entries allowed
                            </p>

                            <p className="mt-0.5 text-xs text-slate-500">
                                Set how many late entries this student is allowed.
                            </p>
                        </div>

                        {isEditingLate ? (
                            <div className="flex flex-wrap items-center gap-2">
                                <input
                                    type="number"
                                    min="0"
                                    step="1"
                                    value={lateDraft}
                                    onChange={(e) => setLateDraft(e.target.value)}
                                    onKeyDown={(e) => {
                                        if (e.key === "Enter") saveLateAllowed();
                                        if (e.key === "Escape") cancelEditingLate();
                                    }}
                                    disabled={savingLate}
                                    autoFocus
                                    aria-label="Late entries allowed"
                                    className="w-24 rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-[#04204f] outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20 disabled:opacity-60"
                                />

                                <button
                                    type="button"
                                    onClick={saveLateAllowed}
                                    disabled={savingLate}
                                    className="flex items-center gap-1.5 rounded-lg bg-[#04204f] px-3.5 py-2 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {savingLate ? (
                                        <LoaderCircle size={16} className="animate-spin" />
                                    ) : (
                                        <Check size={16} />
                                    )}
                                    Save
                                </button>

                                <button
                                    type="button"
                                    onClick={cancelEditingLate}
                                    disabled={savingLate}
                                    className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <X size={16} />
                                    Cancel
                                </button>
                            </div>
                        ) : (
                            <div className="flex items-center gap-3">
                                <span className="rounded-lg border border-amber-100 bg-amber-50 px-4 py-1.5 text-lg font-bold text-amber-700">
                                    {lateAllowedCount ?? "—"}
                                </span>

                                <button
                                    type="button"
                                    onClick={startEditingLate}
                                    className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                                >
                                    <Pencil size={15} />
                                    Edit
                                </button>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* 2. Monthly Attendance Overview */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">

                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <GraduationCap size={20} className="text-[#04204f]" />

                        <h2 className="text-base font-bold text-[#04204f]">
                            Monthly Attendance Overview
                        </h2>
                    </div>

                    <span className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-[#04204f]">
                        {monthName}
                    </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5 lg:grid-cols-4">

                    {summaryCards.map((item) => {
                        const Icon = item.icon;

                        return (
                            <div
                                key={item.label}
                                className={`flex items-center gap-2.5 rounded-lg border ${item.border} ${item.bg} p-2.5 sm:p-3`}
                            >
                                <Icon size={23} className={item.color} />

                                <div className="min-w-0">
                                    <p className="text-[11px] font-medium text-slate-600 sm:text-xs">
                                        {item.label}
                                    </p>

                                    <p className={`text-lg font-bold sm:text-xl ${item.color}`}>
                                        {item.value}
                                    </p>
                                </div>
                            </div>
                        );
                    })}

                </div>
            </div>

            {/* 3. Calendar and 4. Late Records */}
            <div className="mb-4 grid grid-cols-1 items-start gap-4 lg:grid-cols-2">

                {/* Attendance Calendar */}
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">

                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <CalendarDays size={19} className="text-[#04204f]" />

                            <h2 className="text-sm font-bold text-[#04204f] sm:text-base">
                                Attendance Calendar
                            </h2>
                        </div>

                        <div className="flex items-center gap-1.5">
                            <button
                                type="button"
                                onClick={() => changeMonth(-1)}
                                className="rounded-lg border border-slate-200 p-1.5 text-[#04204f] transition hover:bg-slate-50"
                                aria-label="Previous month"
                            >
                                <ChevronLeft size={17} />
                            </button>

                            <span className="min-w-[110px] text-center text-xs font-bold text-[#04204f] sm:text-sm">
                                {monthName}
                            </span>

                            <button
                                type="button"
                                onClick={() => changeMonth(1)}
                                disabled={isCurrentMonth}
                                className="rounded-lg border border-slate-200 p-1.5 text-[#04204f] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
                                aria-label="Next month"
                            >
                                <ChevronRight size={17} />
                            </button>
                        </div>
                    </div>

                    {/* Calendar Legend */}
                    <div className="mb-3 flex flex-wrap gap-3 text-[11px] text-slate-600 sm:text-xs">
                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-green-500" />
                            Present
                        </span>

                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-amber-500" />
                            Late
                        </span>

                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-red-500" />
                            Absent
                        </span>

                        <span className="flex items-center gap-1">
                            <span className="h-2 w-2 rounded-full bg-slate-300" />
                            Upcoming / No Record
                        </span>
                    </div>

                    {/* Calendar Grid */}
                    <div className="grid grid-cols-7 gap-1">

                        {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(
                            (day) => (
                                <div
                                    key={day}
                                    className="py-1.5 text-center text-[11px] font-bold text-slate-500 sm:text-xs"
                                >
                                    {day}
                                </div>
                            )
                        )}

                        {calendarDays.map((day, index) => (
                            <div
                                key={index}
                                className={`flex h-8 items-center justify-center rounded-md border text-xs font-semibold sm:h-9 ${getCalendarStyle(day)}`}
                            >
                                {day}
                            </div>
                        ))}

                    </div>

                    {loading && (
                        <p className="mt-3 flex items-center justify-center gap-1.5 text-xs font-semibold text-[#04204f]">
                            <LoaderCircle size={14} className="animate-spin" />
                            Loading attendance...
                        </p>
                    )}

                    {!loading && error && (
                        <p className="mt-3 text-center text-xs font-semibold text-red-600">
                            {error}{" "}
                            <button
                                type="button"
                                onClick={retry}
                                className="font-bold underline"
                            >
                                Try again
                            </button>
                        </p>
                    )}

                    {!loading && !error && records.length === 0 && (
                        <p className="mt-3 text-center text-xs text-slate-400">
                            Attendance records are not available yet.
                        </p>
                    )}
                </div>

                {/* Late Entry Records */}
                <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">

                    <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                            <Clock size={19} className="text-[#04204f]" />

                            <h2 className="text-sm font-bold text-[#04204f] sm:text-base">
                                Late Entry Records
                            </h2>
                        </div>

                        <span className="whitespace-nowrap rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            {lateRecords.length} Records
                        </span>
                    </div>

                    {loading ? (
                        <LoadingState text="Loading late entries..." />
                    ) : error ? (
                        <ErrorState message={error} onRetry={retry} />
                    ) : lateRecords.length > 0 ? (
                        <div className="max-h-[300px] overflow-auto">
                            <table className="w-full min-w-[330px] text-left text-xs sm:text-sm">

                                <thead className="sticky top-0 z-10">
                                    <tr className="text-white">
                                        <th className="rounded-l-lg bg-[#04204f] px-3 py-2">Date</th>
                                        <th className="bg-[#04204f] px-3 py-2">Time</th>
                                        <th className="rounded-r-lg bg-[#04204f] px-3 py-2">Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {lateRecords.map((record) => (
                                        <tr
                                            key={record.date}
                                            className="border-b border-slate-100 transition hover:bg-slate-50"
                                        >
                                            <td className="whitespace-nowrap px-3 py-2 text-[#04204f]">
                                                {formatDisplayDate(record.date)}
                                            </td>

                                            <td className="whitespace-nowrap px-3 py-2">
                                                {formatTime(record.entryTime)}
                                            </td>

                                            <td className="px-3 py-2">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[record.status]}`}
                                                >
                                                    {STATUS_LABELS[record.status]}
                                                </span>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>

                            </table>
                        </div>
                    ) : (
                        <div className="flex min-h-[100px] flex-col items-center justify-center text-center">
                            <Clock size={26} className="mb-2 text-slate-300" />

                            <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                                No late entry records available.
                            </p>

                            <p className="mt-1 text-[11px] text-slate-400">
                                Records will appear here when available.
                            </p>
                        </div>
                    )}
                </div>
            </div>

            {/* 5. Attendance History */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-4">

                <div className="mb-3 flex items-center gap-2">
                    <ClipboardList size={20} className="text-[#04204f]" />

                    <h2 className="text-base font-bold text-[#04204f]">
                        Attendance History
                    </h2>
                </div>

                {loading ? (
                    <LoadingState text="Loading attendance history..." minHeight="min-h-[90px]" />
                ) : error ? (
                    <ErrorState message={error} onRetry={retry} minHeight="min-h-[90px]" />
                ) : records.length > 0 ? (
                    <div className="max-h-[400px] overflow-auto">
                        <table className="w-full min-w-[420px] text-left text-xs sm:text-sm">

                            <thead className="sticky top-0 z-10">
                                <tr className="text-white">
                                    <th className="rounded-l-lg bg-[#04204f] px-3 py-2">Date</th>
                                    <th className="bg-[#04204f] px-3 py-2">Status</th>
                                    <th className="rounded-r-lg bg-[#04204f] px-3 py-2">Entry Time</th>
                                </tr>
                            </thead>

                            <tbody>
                                {records.map((record) => (
                                    <tr
                                        key={record.date}
                                        className="border-b border-slate-200 transition hover:bg-slate-50"
                                    >
                                        <td className="whitespace-nowrap px-3 py-2 font-medium text-[#04204f]">
                                            {formatDisplayDate(record.date)}
                                        </td>

                                        <td className="px-3 py-2">
                                            <span
                                                className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${STATUS_STYLES[record.status] || "bg-slate-100 text-slate-600"}`}
                                            >
                                                {STATUS_LABELS[record.status] || record.status}
                                            </span>
                                        </td>

                                        <td className="whitespace-nowrap px-3 py-2">
                                            {formatTime(record.entryTime)}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>

                        </table>
                    </div>
                ) : (
                    <div className="flex min-h-[90px] flex-col items-center justify-center text-center">
                        <ClipboardList size={26} className="mb-2 text-slate-300" />

                        <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                            No attendance history available.
                        </p>

                        <p className="mt-1 text-[11px] text-slate-400">
                            Attendance history will appear here once data is available.
                        </p>
                    </div>
                )}
            </div>

            {showStatusConfirm && (
                <ConfirmDialog
                    title="Deactivate account?"
                    message={`${student?.name || "This student"}'s account will be marked as inactive.`}
                    confirmLabel="Deactivate"
                    loading={savingStatus}
                    onConfirm={toggleActiveStatus}
                    onCancel={() => setShowStatusConfirm(false)}
                />
            )}

        </div>
    );
};