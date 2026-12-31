import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
    Home,
    ChevronRight,
    Settings,
    Clock,
    MapPin,
    CheckCircle2,
    Bell,
    Pencil,
    Save,
    X,
    LoaderCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import { useAuth } from "../context/AuthContext";
import { useDepartments } from "../context/DepartmentsContext";

const GATE_SETTINGS_API = "http://localhost:3000/api/gate-settings";

const TIME_PATTERN = /^\d{2}:\d{2}$/;


// "09:10:00" -> "09:10"  
const toHHMM = (value) => String(value ?? "").slice(0, 5);

// "09:10" -> "09:10 AM"
const formatTime12 = (time) => {
    if (!TIME_PATTERN.test(time || "")) return "—";

    const [h, m] = time.split(":");
    const hours = Number(h);
    const period = hours >= 12 ? "PM" : "AM";
    const hours12 = hours % 12 === 0 ? 12 : hours % 12;

    return `${String(hours12).padStart(2, "0")}:${m} ${period}`;
};

const numberToString = (value) =>
    value !== null && value !== undefined && value !== ""
        ? String(Number(value))
        : "";

// API data
const toFormValues = (data) => ({
    late_entry_time: toHHMM(data?.late_entry_time),
    absence_marking_time: toHHMM(data?.absence_marking_time),
    distance_threshold_km: numberToString(data?.distance_threshold_km),
    allowance_within_threshold: numberToString(data?.allowance_within_threshold),
    allowance_beyond_threshold: numberToString(data?.allowance_beyond_threshold),
});

const EMPTY_FORM = toFormValues(null);

const isSameNumber = (a, b) => {
    if (a === "" && b === "") return true;
    if (a === "" || b === "") return false;

    return Number(a) === Number(b);
};

const fieldClass = (hasError) =>
    `w-full rounded-lg border ${hasError ? "border-red-400" : "border-slate-300"} bg-white px-3 py-2.5 text-sm font-semibold text-[#04204f] outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20 disabled:cursor-not-allowed disabled:opacity-60`;

const readOnlyClass =
    "rounded-lg border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm font-semibold text-[#04204f]";

const SettingCard = ({ icon: Icon, title, description, error, children }) => (
    <div className="flex items-start gap-4 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-slate-100">
            <Icon size={24} className="text-[#04204f]" />
        </div>

        <div className="min-w-0 flex-1">
            <h3 className="text-base font-bold text-[#04204f]">{title}</h3>

            <p className="mb-3 text-sm text-slate-500">{description}</p>

            {children}

            {error && (
                <p role="alert" className="mt-1.5 text-xs font-semibold text-red-600">
                    {error}
                </p>
            )}
        </div>
    </div>
);

const TimeField = ({ label, value, editing, disabled, error, onChange, onEnter }) => (
    <div className="relative">
        <Clock
            size={18}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#04204f]"
        />

        {editing ? (
            <input
                type="time"
                aria-label={label}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={onEnter}
                disabled={disabled}
                className={`${fieldClass(error)} pl-10`}
            />
        ) : (
            <div className={`${readOnlyClass} pl-10`}>{formatTime12(value)}</div>
        )}
    </div>
);

const NumberField = ({
    label,
    value,
    editing,
    disabled,
    error,
    step = "1",
    suffix,
    onChange,
    onEnter,
}) => (
    <div className="flex">
        {editing ? (
            <input
                type="number"
                min="0"
                step={step}
                aria-label={label}
                value={value}
                onChange={(e) => onChange(e.target.value)}
                onKeyDown={onEnter}
                disabled={disabled}
                className={`${fieldClass(error)} ${suffix ? "rounded-r-none" : ""}`}
            />
        ) : (
            <div className={`${readOnlyClass} w-full ${suffix ? "rounded-r-none" : ""}`}>
                {value === "" ? "—" : value}
            </div>
        )}

        {suffix && (
            <span className="flex items-center rounded-r-lg border border-l-0 border-slate-300 bg-slate-100 px-4 text-sm font-bold text-[#04204f]">
                {suffix}
            </span>
        )}
    </div>
);

const CenteredMessage = ({ children }) => (
    <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#04204f]">
        {children}
    </div>
);

/* ------------------------------ Component ----------------------------- */

export const GateSettings = ({ department, onBack, onOpenCourses }) => {

    const { user } = useAuth();
    const isAdmin = ["HOD", "DIRECTOR"].includes(
        String(user?.role).toUpperCase()
    );

    const { findDepartment, loading: departmentsLoading } = useDepartments();

    const departmentName = decodeURIComponent(department || "");
    const found = findDepartment(departmentName);
    const departmentInfo = found?.department;

    const parent = found?.parent ?? null;
    const departmentCode = parent ? parent.code : departmentName;
    const courseCode = parent ? departmentName : null;

    const needsCourse =
        Boolean(departmentInfo) && !parent && departmentInfo.courses.length > 0;

    const canFetch = Boolean(departmentInfo) && !needsCourse;

    const buildQuery = () => {
        const params = new URLSearchParams({ department: departmentCode });

        if (courseCode) params.set("course", courseCode);

        return params.toString();
    };

    /* ---------- Load settings ---------- */

    const [settings, setSettings] = useState(null); // saved values (form format)
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        if (!canFetch) return;

        const controller = new AbortController();

        const loadSettings = async () => {
            try {
                setLoading(true);
                setError(null);
                setSettings(null);

                const response = await fetch(
                    `${GATE_SETTINGS_API}?${buildQuery()}`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal,
                    }
                );

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to fetch gate settings."
                    );
                }

                setSettings(toFormValues(data.data));
            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Gate Settings Error:", err);
                setError(err.message || "Something went wrong.");
            } finally {
                if (!controller.signal.aborted) {
                    setLoading(false);
                }
            }
        };

        loadSettings();

        return () => controller.abort();
    }, [canFetch, departmentCode, courseCode, reloadKey]);

    const retry = () => setReloadKey((key) => key + 1);

    /* ---------- Edit / Save ---------- */

    const [isEditing, setIsEditing] = useState(false);
    const [form, setForm] = useState(EMPTY_FORM);
    const [formErrors, setFormErrors] = useState({});
    const [saving, setSaving] = useState(false);

    const startEditing = () => {
        setForm(settings);
        setFormErrors({});
        setIsEditing(true);
    };

    const cancelEditing = () => {
        setIsEditing(false);
        setForm(EMPTY_FORM);
        setFormErrors({});
    };

    const updateField = (field, value) => {
        setForm((prev) => ({ ...prev, [field]: value }));
        setFormErrors((prev) => ({ ...prev, [field]: undefined }));
    };

    const handleSave = async () => {
        // only changed values will be in updates object
        const updates = {};
        const errors = {};

        ["late_entry_time", "absence_marking_time"].forEach((field) => {
            if (form[field] !== settings[field]) {
                if (!TIME_PATTERN.test(form[field])) {
                    errors[field] = "Select a valid time.";
                } else {
                    updates[field] = `${form[field]}:00`;
                }
            }
        });

        if (
            !isSameNumber(
                form.distance_threshold_km,
                settings.distance_threshold_km
            )
        ) {
            const distance = Number(form.distance_threshold_km);

            if (
                form.distance_threshold_km === "" ||
                !Number.isFinite(distance) ||
                distance < 0
            ) {
                errors.distance_threshold_km =
                    "Enter a valid distance (0 or more).";
            } else {
                updates.distance_threshold_km = distance;
            }
        }

        [
            "allowance_within_threshold",
            "allowance_beyond_threshold",
        ].forEach((field) => {
            if (!isSameNumber(form[field], settings[field])) {
                const count = Number(form[field]);

                if (form[field] === "" || !Number.isInteger(count) || count < 0) {
                    errors[field] = "Enter a whole number (0 or more).";
                } else {
                    updates[field] = count;
                }
            }
        });

        // to handle Absent marking time, after the entry time
        if (
            ("late_entry_time" in updates || "absence_marking_time" in updates) &&
            !errors.late_entry_time &&
            !errors.absence_marking_time &&
            form.absence_marking_time <= form.late_entry_time
        ) {
            errors.absence_marking_time =
                "Absent marking time must be after entry time.";
        }

        if (Object.keys(errors).length > 0) {
            setFormErrors(errors);
            return;
        }

        // if nothing changed, api will not be called
        if (Object.keys(updates).length === 0) {
            // toast.info("No changes to save.");
            cancelEditing();
            return;
        }

        try {
            setSaving(true);

            const response = await fetch(
                `${GATE_SETTINGS_API}?${buildQuery()}`,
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
                    data.message || "Unable to update gate settings."
                );
            }

            setSettings({ ...form });

            toast.success(data.message || "Gate settings updated successfully.");
            cancelEditing();
        } catch (err) {
            console.error("Gate Settings Update Error:", err);
            toast.error(err.message || "Something went wrong.");
        } finally {
            setSaving(false);
        }
    };

    const handleEnter = (event) => {
        if (event.key === "Enter" && !saving) handleSave();
    };

    /* ---------- Screens other than the settings ---------- */

    if (departmentsLoading) {
        return (
            <CenteredMessage>
                <LoaderCircle size={20} className="animate-spin" />
                <span className="font-semibold">Loading...</span>
            </CenteredMessage>
        );
    }

    if (!departmentInfo) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-xl font-bold text-[#04204f]">
                    Department not found
                </h2>

                <button
                    type="button"
                    onClick={onBack}
                    className="mt-4 inline-block font-semibold text-[#04204f] underline"
                >
                    Back to Gate Settings
                </button>
            </div>
        );
    }

    if (needsCourse) {
        return (
            <div className="p-8 text-center">
                <h2 className="text-xl font-bold text-[#04204f]">
                    {departmentName} has courses
                </h2>

                <p className="mt-2 text-sm text-slate-500">
                    Gate settings are set separately for each course.
                </p>

                <button
                    type="button"
                    onClick={() => onOpenCourses?.(departmentName)}
                    className="mt-4 rounded-lg bg-[#04204f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
                >
                    View {departmentName} Courses
                </button>
            </div>
        );
    }

    return (
        <div className="min-h-full w-full bg-white px-6 py-8 sm:px-8 lg:px-10">

            {/* Breadcrumb */}
            <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-[#04204f]">
                <Link to="/admin" className="flex items-center">
                    <Home size={19} fill="#04204f" />
                </Link>

                <ChevronRight size={15} className="text-slate-400" />

                <button
                    type="button"
                    onClick={onBack}
                    className="font-semibold transition hover:text-[#f2b632]"
                >
                    Gate Settings
                </button>

                {parent && (
                    <>
                        <ChevronRight size={15} className="text-slate-400" />

                        <button
                            type="button"
                            onClick={() => onOpenCourses?.(parent.code)}
                            className="font-semibold transition hover:text-[#f2b632]"
                        >
                            {parent.code} Courses
                        </button>
                    </>
                )}

                <ChevronRight size={15} className="text-slate-400" />

                <span className="font-bold">{departmentName}</span>
            </div>

            {/* Page Heading */}
            <div className="mb-2 flex items-center gap-4 border-b border-[#f2b632] pb-3">
                <Settings
                    size={38}
                    strokeWidth={2.5}
                    className="shrink-0 text-[#04204f]"
                />

                <h1 className="text-2xl font-bold text-[#04204f] sm:text-3xl">
                    Gate Settings
                </h1>
            </div>

            <p className="mb-6 text-sm font-semibold text-slate-500 sm:text-base">
                {departmentName} · {departmentInfo.courseName}
            </p>

            {loading ? (
                <CenteredMessage>
                    <LoaderCircle size={20} className="animate-spin" />
                    <span className="font-semibold">Loading gate settings...</span>
                </CenteredMessage>

            ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
                    <p className="text-sm font-semibold text-red-600">{error}</p>

                    <button
                        type="button"
                        onClick={retry}
                        className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                    >
                        Try again
                    </button>
                </div>

            ) : settings ? (
                <>
                    <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">

                        <SettingCard
                            icon={Clock}
                            title="Entry Time"
                            description="Set the regular entry time for the gate"
                            error={formErrors.late_entry_time}
                        >
                            <TimeField
                                label="Entry Time"
                                value={isEditing ? form.late_entry_time : settings.late_entry_time}
                                editing={isEditing}
                                disabled={saving}
                                error={formErrors.late_entry_time}
                                onChange={(value) => updateField("late_entry_time", value)}
                                onEnter={handleEnter}
                            />
                        </SettingCard>

                        <SettingCard
                            icon={MapPin}
                            title="Distance Threshold"
                            description="Set distance for late entry"
                            error={formErrors.distance_threshold_km}
                        >
                            <NumberField
                                label="Distance Threshold"
                                value={isEditing ? form.distance_threshold_km : settings.distance_threshold_km}
                                editing={isEditing}
                                disabled={saving}
                                error={formErrors.distance_threshold_km}
                                step="0.01"
                                suffix="KM"
                                onChange={(value) => updateField("distance_threshold_km", value)}
                                onEnter={handleEnter}
                            />
                        </SettingCard>

                        <SettingCard
                            icon={CheckCircle2}
                            title="Allowance Within Threshold"
                            description="Allow late entry this many times"
                            error={formErrors.allowance_within_threshold}
                        >
                            <NumberField
                                label="Allowance Within Threshold"
                                value={isEditing ? form.allowance_within_threshold : settings.allowance_within_threshold}
                                editing={isEditing}
                                disabled={saving}
                                error={formErrors.allowance_within_threshold}
                                onChange={(value) => updateField("allowance_within_threshold", value)}
                                onEnter={handleEnter}
                            />
                        </SettingCard>

                        <SettingCard
                            icon={Clock}
                            title="Allowance Beyond Threshold"
                            description="Allow late entry this many times"
                            error={formErrors.allowance_beyond_threshold}
                        >
                            <NumberField
                                label="Allowance Beyond Threshold"
                                value={isEditing ? form.allowance_beyond_threshold : settings.allowance_beyond_threshold}
                                editing={isEditing}
                                disabled={saving}
                                error={formErrors.allowance_beyond_threshold}
                                onChange={(value) => updateField("allowance_beyond_threshold", value)}
                                onEnter={handleEnter}
                            />
                        </SettingCard>

                        <SettingCard
                            icon={Bell}
                            title="Absent Marking Time"
                            description="Mark absent after this time"
                            error={formErrors.absence_marking_time}
                        >
                            <TimeField
                                label="Absent Marking Time"
                                value={isEditing ? form.absence_marking_time : settings.absence_marking_time}
                                editing={isEditing}
                                disabled={saving}
                                error={formErrors.absence_marking_time}
                                onChange={(value) => updateField("absence_marking_time", value)}
                                onEnter={handleEnter}
                            />
                        </SettingCard>

                    </div>

                    {/* Edit / Save (sirf admin ko) */}
                    {isAdmin && (
                        <div className="mt-6 flex flex-wrap items-center gap-3">
                            {isEditing ? (
                                <>
                                    <button
                                        key="save"
                                        type="button"
                                        onClick={handleSave}
                                        disabled={saving}
                                        className="flex items-center gap-2 rounded-xl bg-[#04204f] px-6 py-3 text-sm font-bold text-white ring-2 ring-[#f2b632] transition hover:bg-[#f2b632] hover:text-[#04204f] disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        {saving ? (
                                            <LoaderCircle size={18} className="animate-spin" />
                                        ) : (
                                            <Save size={18} />
                                        )}
                                        Save Changes
                                    </button>

                                    <button
                                        key="cancel"
                                        type="button"
                                        onClick={cancelEditing}
                                        disabled={saving}
                                        className="flex items-center gap-2 rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-[#04204f] transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
                                    >
                                        <X size={18} />
                                        Cancel
                                    </button>
                                </>
                            ) : (
                                <button
                                    key="edit"
                                    type="button"
                                    onClick={startEditing}
                                    className="flex items-center gap-2 rounded-xl bg-[#04204f] px-6 py-3 text-sm font-bold text-white ring-2 ring-[#f2b632] transition hover:bg-[#f2b632] hover:text-[#04204f]"
                                >
                                    <Pencil size={18} />
                                    Edit
                                </button>
                            )}
                        </div>
                    )}
                </>
            ) : null}
        </div>
    );
};