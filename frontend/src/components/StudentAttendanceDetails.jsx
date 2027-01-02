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
import { useOptionalDepartments } from "../context/DepartmentsContext";
import { useStudents } from "../context/StudentsContext";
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
    } catch (e) {
        console.log("Session data is not available ", e);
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


const SEMESTERS = [1, 2, 3, 4, 5, 6];
const SECTIONS = ["A", "B"];

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^\d{10}$/;

const toFormValues = (student) => ({
    name: String(student?.name ?? "").trim(),
    email: String(student?.email ?? "").trim(),
    phone: student?.phone != null ? String(student.phone).trim() : "",
    department_code: student?.department_code ?? "",
    course_code: student?.course_code ?? "",
    semester: student?.semester != null ? String(student.semester) : "",
    section: student?.section ? String(student.section).toUpperCase() : "",
    distance_from_college_km:
        student?.distance_from_college_km != null
            ? String(student.distance_from_college_km)
            : "",
});

const EMPTY_FORM = toFormValues(null);

const isSameNumber = (a, b) => {
    if (a === "" && b === "") return true;
    if (a === "" || b === "") return false;

    return Number(a) === Number(b);
};

const fieldClass = (hasError) =>
    `w-full rounded-lg border ${hasError ? "border-red-400" : "border-slate-300"} bg-white px-3 py-2 text-sm font-semibold text-[#04204f] outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20 disabled:cursor-not-allowed disabled:opacity-60`;

const FormField = ({ label, htmlFor, error, children }) => (
    <div className="min-w-0">
        <label
            htmlFor={htmlFor}
            className="mb-1 block text-xs font-semibold text-slate-500"
        >
            {label}
        </label>

        {children}

        {error && (
            <p role="alert" className="mt-1 text-xs font-semibold text-red-600">
                {error}
            </p>
        )}
    </div>
);


export const StudentAttendanceDetails = ({
    student,
    onBack,
    onStudentUpdate,
    backLabel = "Back to Students",
}) => {
    const { user } = useAuth();
    const isAdmin = ["HOD", "DIRECTOR"].includes(
        String(user?.role).toUpperCase()
    );

    const departmentsContext = useOptionalDepartments();
    const departments = departmentsContext?.departments ?? [];
    const departmentsLoading = departmentsContext?.loading ?? false;
    const clearStudentsCache = useStudents()?.clearStudentsCache;

    const rollNumber = student?.roll_number;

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
        } catch (e) {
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

            onStudentUpdate?.({ ...student, late_allowance: value });

            // toast.success("Late allowed count updated.");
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

            const newStatus =
                typeof data.is_active === "boolean"
                    ? data.is_active
                    : !student.is_active;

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

    /* ---------- Admin: Edit student details ---------- */

    const [isEditingStudent, setIsEditingStudent] = useState(false);
    const [studentForm, setStudentForm] = useState(EMPTY_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [savingStudent, setSavingStudent] = useState(false);

    const selectedDepartment = departments.find(
        (item) => item.code === studentForm.department_code
    );
    const courseOptions = selectedDepartment?.courses ?? [];

    const startEditingStudent = () => {
        setStudentForm(toFormValues(student));
        setFormErrors({});
        setIsEditingStudent(true);
    };

    const cancelEditingStudent = () => {
        setIsEditingStudent(false);
        setStudentForm(EMPTY_FORM);
        setFormErrors({});
    };

    const updateFormField = (field, value) => {
        setStudentForm((prev) => ({ ...prev, [field]: value }));
        setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleDepartmentChange = (value) => {
        const original = toFormValues(student);

        setStudentForm((prev) => ({
            ...prev,
            department_code: value,
            course_code: value === original.department_code ? original.course_code : "",
        }));

        setFormErrors((prev) => ({
            ...prev,
            department_code: undefined,
            course_code: undefined,
        }));
    };

    const handleSaveStudent = async (event) => {
        event.preventDefault();

        const original = toFormValues(student);

        const form = {
            ...studentForm,
            name: studentForm.name.trim(),
            email: studentForm.email.trim(),
            phone: studentForm.phone.trim(),
            distance_from_college_km: studentForm.distance_from_college_km.trim(),
        };

        const updates = {};
        const errors = {};

        if (form.name !== original.name) {
            if (!form.name) errors.name = "Name is required.";
            else updates.name = form.name;
        }

        if (form.email !== original.email) {
            if (!EMAIL_PATTERN.test(form.email)) {
                errors.email = "Enter a valid email address.";
            } else {
                updates.email = form.email;
            }
        }

        if (form.phone !== original.phone) {
            if (!PHONE_PATTERN.test(form.phone)) {
                errors.phone = "Phone number must be 10 digits.";
            } else {
                updates.phone = form.phone;
            }
        }

        if (form.semester !== original.semester) {
            if (!SEMESTERS.includes(Number(form.semester))) {
                errors.semester = "Select a semester.";
            } else {
                updates.semester = Number(form.semester);
            }
        }

        if (form.section !== original.section) {
            if (!SECTIONS.includes(form.section)) {
                errors.section = "Select a section.";
            } else {
                updates.section = form.section;
            }
        }

        if (
            !isSameNumber(
                form.distance_from_college_km,
                original.distance_from_college_km
            )
        ) {
            const distance = Number(form.distance_from_college_km);

            if (
                form.distance_from_college_km === "" ||
                !Number.isFinite(distance) ||
                distance < 0
            ) {
                errors.distance_from_college_km =
                    "Enter a valid distance (0 or more).";
            } else {
                updates.distance_from_college_km = distance;
            }
        }

        // Department + course
        const departmentChanged = form.department_code !== original.department_code;
        const courseChanged = form.course_code !== original.course_code;

        if (departmentChanged && !form.department_code) {
            errors.department_code = "Select a department.";
        } else if (departmentChanged || courseChanged) {
            const departmentCourses =
                departments.find((item) => item.code === form.department_code)
                    ?.courses ?? [];

            if (departmentChanged) {
                updates.department_code = form.department_code;
            }

            if (departmentCourses.length > 0) {
                // Department me courses hain -> course chunna zaroori
                if (!form.course_code) {
                    errors.course_code = "Select a course.";
                } else if (
                    !departmentCourses.some((item) => item.code === form.course_code)
                ) {
                    errors.course_code = "Select a valid course.";
                } else if (courseChanged) {
                    updates.course_code = form.course_code;
                }
            } else if (courseChanged) {
                // Naye department me course nahi -> purana course hata do
                updates.course_code = null;
            }
        }

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        // Kuch badla hi nahi -> request nahi jaayegi
        if (Object.keys(updates).length === 0) {
            // toast.info("No changes to save.");
            cancelEditingStudent();
            return;
        }

        try {
            setSavingStudent(true);

            const response = await fetch(
                `${API_BASE}/students/${encodeURIComponent(rollNumber)}`,
                {
                    method: "PATCH",
                    credentials: "include",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ updates }),
                }
            );

            const data = await response.json();

            if (!response.ok || !data.success) {
                throw new Error(
                    data.message || "Unable to update student details."
                );
            }

            onStudentUpdate?.({ ...student, ...updates });

            clearStudentsCache?.();

            toast.success(data.message || "Student updated successfully.");
            cancelEditingStudent();
        } catch (err) {
            console.error("Student Update Error:", err);
            toast.error(err.message || "Something went wrong.");
        } finally {
            setSavingStudent(false);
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
                    {
                        backLabel && (
                            <>
                                <ArrowLeft size={17} />
                                {backLabel}
                            </>
                        )
                    }
                </button>

                <h1 className="text-xl font-bold text-[#04204f] sm:text-2xl">
                    Student Attendance Details
                </h1>
            </div>

            {/* 1. Student Information */}
            <div className="mb-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                        <UserRound size={20} className="text-[#04204f]" />

                        <h2 className="text-base font-bold text-[#04204f]">
                            Student Information
                        </h2>
                    </div>

                    {isAdmin && !isEditingStudent && (
                        <button
                            type="button"
                            onClick={startEditingStudent}
                            className="flex items-center gap-1.5 rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                        >
                            <Pencil size={15} />
                            Edit
                        </button>
                    )}
                </div>

                <div className="grid grid-cols-1 gap-4 xl:grid-cols-[220px_minmax(0,1fr)]">

                    {/* Student Profile */}
                    <div className="flex items-center gap-4 border-b border-slate-100 pb-4 xl:border-b-0 xl:border-r xl:pb-0 xl:pr-5">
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
                    {isEditingStudent ? (
                        <form onSubmit={handleSaveStudent} noValidate>
                            <div className="grid grid-cols-2 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">

                                <FormField label="Name" htmlFor="edit-name" error={formErrors.name}>
                                    <input
                                        id="edit-name"
                                        type="text"
                                        value={studentForm.name}
                                        onChange={(e) => updateFormField("name", e.target.value)}
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.name)}
                                    />
                                </FormField>

                                <FormField label="Email" htmlFor="edit-email" error={formErrors.email}>
                                    <input
                                        id="edit-email"
                                        type="email"
                                        value={studentForm.email}
                                        onChange={(e) => updateFormField("email", e.target.value)}
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.email)}
                                    />
                                </FormField>

                                <FormField label="Phone" htmlFor="edit-phone" error={formErrors.phone}>
                                    <input
                                        id="edit-phone"
                                        type="tel"
                                        inputMode="numeric"
                                        maxLength={10}
                                        value={studentForm.phone}
                                        onChange={(e) => updateFormField("phone", e.target.value)}
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.phone)}
                                    />
                                </FormField>

                                <FormField label="Department" htmlFor="edit-department" error={formErrors.department_code}>
                                    <select
                                        id="edit-department"
                                        value={studentForm.department_code}
                                        onChange={(e) => handleDepartmentChange(e.target.value)}
                                        disabled={savingStudent || departmentsLoading}
                                        className={fieldClass(formErrors.department_code)}
                                    >
                                        <option value="">Select department</option>

                                        {departments.map((item) => (
                                            <option key={item.code} value={item.code}>
                                                {item.code}
                                            </option>
                                        ))}

                                        {/* Purana department list me na ho to bhi dikhe */}
                                        {studentForm.department_code && !selectedDepartment && (
                                            <option value={studentForm.department_code}>
                                                {studentForm.department_code}
                                            </option>
                                        )}
                                    </select>
                                </FormField>

                                <FormField label="Course" htmlFor="edit-course" error={formErrors.course_code}>
                                    <select
                                        id="edit-course"
                                        value={studentForm.course_code}
                                        onChange={(e) => updateFormField("course_code", e.target.value)}
                                        disabled={savingStudent || courseOptions.length === 0}
                                        className={fieldClass(formErrors.course_code)}
                                    >
                                        <option value="">
                                            {courseOptions.length === 0 ? "No courses" : "Select course"}
                                        </option>

                                        {courseOptions.map((item) => (
                                            <option key={item.code} value={item.code}>
                                                {item.code}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                <FormField label="Semester" htmlFor="edit-semester" error={formErrors.semester}>
                                    <select
                                        id="edit-semester"
                                        value={studentForm.semester}
                                        onChange={(e) => updateFormField("semester", e.target.value)}
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.semester)}
                                    >
                                        <option value="">Select semester</option>

                                        {SEMESTERS.map((item) => (
                                            <option key={item} value={String(item)}>
                                                Semester {item}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                <FormField label="Section" htmlFor="edit-section" error={formErrors.section}>
                                    <select
                                        id="edit-section"
                                        value={studentForm.section}
                                        onChange={(e) => updateFormField("section", e.target.value)}
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.section)}
                                    >
                                        <option value="">Select section</option>

                                        {SECTIONS.map((item) => (
                                            <option key={item} value={item}>
                                                Section {item}
                                            </option>
                                        ))}
                                    </select>
                                </FormField>

                                <FormField label="Distance from College (km)" htmlFor="edit-distance" error={formErrors.distance_from_college_km}>
                                    <input
                                        id="edit-distance"
                                        type="number"
                                        min="0"
                                        step="0.01"
                                        value={studentForm.distance_from_college_km}
                                        onChange={(e) =>
                                            updateFormField("distance_from_college_km", e.target.value)
                                        }
                                        disabled={savingStudent}
                                        className={fieldClass(formErrors.distance_from_college_km)}
                                    />
                                </FormField>

                            </div>

                            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                                <button
                                    type="button"
                                    onClick={cancelEditingStudent}
                                    disabled={savingStudent}
                                    className="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    <X size={16} />
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    disabled={savingStudent}
                                    className="flex items-center justify-center gap-1.5 rounded-lg bg-[#04204f] px-5 py-2 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f] disabled:cursor-not-allowed disabled:opacity-60"
                                >
                                    {savingStudent ? (
                                        <LoaderCircle size={16} className="animate-spin" />
                                    ) : (
                                        <Check size={16} />
                                    )}
                                    Save Changes
                                </button>
                            </div>
                        </form>
                    ) : (
                        <div className="grid grid-cols-1 gap-x-5 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">

                            {/* Department */}
                            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                    <GraduationCap size={15} />
                                    <span className="text-xs">Department</span>
                                </div>

                                <p className="text-sm font-semibold text-[#04204f]">
                                    {student?.department_code || "—"}
                                </p>
                            </div>

                            {/* Course (sirf tab dikhega jab student ka course ho) */}
                            {student?.course_code && (
                                <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                    <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                        <GraduationCap size={15} />
                                        <span className="text-xs">Course</span>
                                    </div>

                                    <p className="text-sm font-semibold text-[#04204f]">
                                        {student.course_code}
                                    </p>
                                </div>
                            )}

                            {/* Semester */}
                            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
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
                            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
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
                            <div className="col-span-2 min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 lg:col-span-1">
                                <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                    <Mail size={15} />
                                    <span className="text-xs">Email</span>
                                </div>

                                <p className="break-all text-sm font-semibold text-[#04204f]">
                                    {student?.email || "—"}
                                </p>
                            </div>

                            {/* Phone */}
                            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
                                <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                    <Phone size={15} />
                                    <span className="text-xs">Phone</span>
                                </div>

                                <p className="text-sm font-semibold text-[#04204f]">
                                    {student?.phone || "—"}
                                </p>
                            </div>

                            {/* Distance */}
                            <div className="min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3">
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
                            <div className="col-span-2 min-w-0 rounded-xl border border-slate-200 bg-slate-50/70 p-3 lg:col-span-1">
                                <div className="mb-1 flex items-center gap-1.5 text-slate-400">
                                    <UserCheck size={15} />
                                    <span className="text-xs">Account Status</span>
                                </div>

                                {student?.is_active === undefined ? (
                                    <span className="text-sm text-slate-400">—</span>
                                ) : (
                                    <div className="flex items-center justify-between gap-2">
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
                    )}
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