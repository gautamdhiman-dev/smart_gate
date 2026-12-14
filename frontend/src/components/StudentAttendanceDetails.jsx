import { useMemo, useState } from "react";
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
} from "lucide-react";

export const StudentAttendanceDetails = ({
    student,
    attendanceRecords = [],
    lateRecords = [],
    onBack,
    onMonthChange,
}) => {
    const [currentMonth, setCurrentMonth] = useState(new Date());

    const year = currentMonth.getFullYear();
    const month = currentMonth.getMonth();

    const monthName = currentMonth.toLocaleString("en-US", {
        month: "long",
        year: "numeric",
    });

    // Format date as YYYY-MM-DD
    const formatDate = (date) => {
        const y = date.getFullYear();
        const m = String(date.getMonth() + 1).padStart(2, "0");
        const d = String(date.getDate()).padStart(2, "0");

        return `${y}-${m}-${d}`;
    };

    // Filter attendance records for selected month
    const monthlyAttendance = useMemo(() => {
        return attendanceRecords.filter((record) => {
            const date = new Date(`${record.date}T00:00:00`);

            return (
                date.getFullYear() === year &&
                date.getMonth() === month
            );
        });
    }, [attendanceRecords, year, month]);

    const monthlyLateRecords = useMemo(() => {
        return lateRecords.filter((record) => {
            const date = new Date(`${record.date}T00:00:00`);

            return (
                date.getFullYear() === year &&
                date.getMonth() === month
            );
        });
    }, [lateRecords, year, month]);

    // Attendance calculations
    const presentDays = monthlyAttendance.filter(
        (record) => record.status?.toLowerCase() === "present"
    ).length;

    const absentDays = monthlyAttendance.filter(
        (record) => record.status?.toLowerCase() === "absent"
    ).length;

    const hasAttendanceData = monthlyAttendance.length > 0;

    const attendanceRate =
        presentDays + absentDays > 0
            ? (
                (presentDays / (presentDays + absentDays)) * 100
            ).toFixed(1)
            : null;

    // Calendar
    const firstDay = new Date(year, month, 1).getDay();
    const totalDays = new Date(year, month + 1, 0).getDate();

    const calendarDays = [
        ...Array(firstDay).fill(null),
        ...Array.from({ length: totalDays }, (_, index) => index + 1),
    ];

    const attendanceMap = useMemo(() => {
        const map = {};

        monthlyAttendance.forEach((record) => {
            map[record.date] = record.status?.toLowerCase();
        });

        return map;
    }, [monthlyAttendance]);

    const changeMonth = (direction) => {
        const nextMonth = new Date(year, month + direction, 1);

        setCurrentMonth(nextMonth);

        onMonthChange?.({
            year: nextMonth.getFullYear(),
            month: nextMonth.getMonth() + 1,
        });
    };

    const getCalendarStyle = (day) => {
        if (!day) return "border-transparent";

        const date = formatDate(new Date(year, month, day));
        const status = attendanceMap[date];

        if (status === "present") {
            return "border-green-200 bg-green-100 text-green-700";
        }

        if (status === "absent") {
            return "border-red-200 bg-red-100 text-red-600";
        }

        if (date > formatDate(new Date())) {
            return "border-slate-100 bg-slate-50 text-slate-300";
        }

        return "border-slate-100 bg-slate-50 text-slate-400";
    };

    const studentInfo = [
        {
            label: "Department",
            value: student?.department_code,
            icon: GraduationCap,
        },
        {
            label: "Semester",
            value: student?.semester
                ? `Semester ${student.semester}`
                : null,
            icon: CalendarDays,
        },
        {
            label: "Section",
            value: student?.section
                ? `Section ${student.section}`
                : null,
            icon: UserRound,
        },
        {
            label: "Email",
            value: student?.email,
            icon: Mail,
        },
        {
            label: "Phone",
            value: student?.phone,
            icon: Phone,
        },
    ];

    const summaryCards = [
        {
            label: "Present Days",
            value: hasAttendanceData ? presentDays : "—",
            icon: CheckCircle2,
            color: "text-green-700",
            bg: "bg-green-50",
            border: "border-green-100",
        },
        {
            label: "Absent Days",
            value: hasAttendanceData ? absentDays : "—",
            icon: XCircle,
            color: "text-red-600",
            bg: "bg-red-50",
            border: "border-red-100",
        },
        {
            label: "Late Entries",
            value: hasAttendanceData ? monthlyLateRecords.length : "—",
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

                <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                    View student profile and attendance information.
                </p>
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
                                <span
                                    className={`inline-block rounded-full px-2.5 py-1 text-xs font-bold ${student.is_active
                                            ? "bg-green-50 text-green-700"
                                            : "bg-red-50 text-red-600"
                                        }`}
                                >
                                    {student.is_active ? "Active" : "Inactive"}
                                </span>
                            )}
                        </div>

                    </div>
                </div>
            </div>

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
                                disabled={
                                    year === new Date().getFullYear() &&
                                    month === new Date().getMonth()
                                }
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

                    {!hasAttendanceData && (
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
                            {monthlyLateRecords.length} Records
                        </span>
                    </div>

                    {monthlyLateRecords.length > 0 ? (
                        <div className="overflow-x-auto">
                            <table className="w-full min-w-[330px] text-left text-xs sm:text-sm">

                                <thead>
                                    <tr className="bg-[#04204f] text-white">
                                        <th className="rounded-l-lg px-3 py-2">Date</th>
                                        <th className="px-3 py-2">Time</th>
                                        <th className="rounded-r-lg px-3 py-2">Status</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {monthlyLateRecords.map((record, index) => (
                                        <tr
                                            key={record.id || `${record.date}-${index}`}
                                            className="border-b border-slate-100 transition hover:bg-slate-50"
                                        >
                                            <td className="whitespace-nowrap px-3 py-2 text-[#04204f]">
                                                {record.date}
                                            </td>

                                            <td className="whitespace-nowrap px-3 py-2">
                                                {record.time || "—"}
                                            </td>

                                            <td className="px-3 py-2">
                                                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                                                    Late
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

                {monthlyAttendance.length > 0 ? (
                    <div className="overflow-x-auto">
                        <table className="w-full min-w-[600px] text-left text-xs sm:text-sm">

                            <thead>
                                <tr className="bg-[#04204f] text-white">
                                    <th className="px-3 py-2">Date</th>
                                    <th className="px-3 py-2">Status</th>
                                    <th className="px-3 py-2">Entry Time</th>
                                    <th className="px-3 py-2">Remarks</th>
                                </tr>
                            </thead>

                            <tbody>
                                {monthlyAttendance.map((record, index) => {
                                    const isPresent =
                                        record.status?.toLowerCase() === "present";

                                    return (
                                        <tr
                                            key={record.id || `${record.date}-${index}`}
                                            className="border-b border-slate-200 transition hover:bg-slate-50"
                                        >
                                            <td className="whitespace-nowrap px-3 py-2 font-medium text-[#04204f]">
                                                {record.date}
                                            </td>

                                            <td className="px-3 py-2">
                                                <span
                                                    className={`rounded-full px-2.5 py-1 text-[11px] font-bold ${isPresent
                                                            ? "bg-green-50 text-green-700"
                                                            : "bg-red-50 text-red-600"
                                                        }`}
                                                >
                                                    {record.status}
                                                </span>
                                            </td>

                                            <td className="whitespace-nowrap px-3 py-2">
                                                {record.entryTime || "—"}
                                            </td>

                                            <td className="px-3 py-2">
                                                {record.remarks || "—"}
                                            </td>
                                        </tr>
                                    );
                                })}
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

        </div>
    );

};