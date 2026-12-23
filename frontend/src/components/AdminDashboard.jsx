import { useEffect, useState } from "react";
import {
    ResponsiveContainer,
    LineChart,
    Line,
    XAxis,
    YAxis,
    CartesianGrid,
    Tooltip,
    Legend,
} from "recharts";
import {
    BarChart3,
    GraduationCap,
    CheckCircle2,
    Clock,
    Users,
    Ban,
    TrendingUp,
    ChevronDown,
    LoaderCircle,
    XCircle,
    CalendarX2,
} from "lucide-react";

const TODAY_SUMMARY_API = "http://localhost:3000/api/attendance/summary/today";
const MONTHLY_SUMMARY_API = "http://localhost:3000/api/attendance/summary/date";

const START_YEAR = 2026;

const MONTHS = [
    "January", "February", "March", "April", "May", "June",
    "July", "August", "September", "October", "November", "December",
];

const SHORT_MONTHS = [
    "Jan", "Feb", "Mar", "Apr", "May", "Jun",
    "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

const LINE_COLORS = {
    present: "#04204f",
    late: "#f2b632",
    absent: "#4a9be0",
    notAllowed: "#dc2626",
};

// Helpers function

const toNumber = (value) => Number(value) || 0;

// "2026-12-01" -> "01 Dec"
const formatShortDate = (dateString) => {
    if (!dateString) return "";

    const [, m, d] = String(dateString).slice(0, 10).split("-");

    return `${d} ${SHORT_MONTHS[Number(m) - 1] ?? ""}`.trim();
};

const normalizeTodaySummary = (response) => {
    const source = response?.summary ?? response?.data ?? response ?? {};

    return {
        total:
            source.total_scans !== undefined && source.total_scans !== null
                ? toNumber(source.total_scans)
                : null,
        present: toNumber(source.present_count),
        late: toNumber(source.late_count),
        absent: toNumber(source.absent_count),
        notAllowed: toNumber(source.not_allowed_count),
    };
};

// to manage month api response
const normalizeChart = (response) => {
    const rawChart = response?.chart ?? response?.daily ?? [];

    return rawChart.map((item) => ({
        label: item.label ?? formatShortDate(item.date),
        present: toNumber(item.present ?? item.total_present),
        late: toNumber(item.late ?? item.total_late),
        absent: toNumber(item.absent ?? item.total_absent),
        notAllowed: toNumber(item.not_allowed ?? item.total_not_allowed),
    }));
};

const formatValue = (value) =>
    value === null || value === undefined
        ? "—"
        : Number(value).toLocaleString("en-IN");

const SelectBox = ({ id, label, value, onChange, children }) => (
    <div className="relative">
        <select
            id={id}
            aria-label={label}
            value={value}
            onChange={onChange}
            className="appearance-none rounded-lg border border-slate-200 bg-white py-2 pl-3 pr-9 text-sm font-semibold text-[#04204f] outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20"
        >
            {children}
        </select>

        <ChevronDown
            size={16}
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[#04204f]"
        />
    </div>
);

export const AdminDashboard = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();

    // Today's summary (stat cards)

    const [summary, setSummary] = useState(null);
    const [summaryError, setSummaryError] = useState(null);

    useEffect(() => {
        const controller = new AbortController();

        const loadSummary = async () => {
            try {
                setSummaryError(null);

                const response = await fetch(TODAY_SUMMARY_API, {
                    method: "GET",
                    credentials: "include",
                    signal: controller.signal,
                });

                // 404 = if today's data is not present
                if (response.status === 404) {
                    setSummary(null);
                    return;
                }

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to fetch today's summary."
                    );
                }

                setSummary(normalizeTodaySummary(data));
            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Today Summary Error:", err);
                setSummary(null);
                setSummaryError(err.message || "Something went wrong.");
            }
        };

        loadSummary();

        return () => controller.abort();
    }, []);

    // Monthly chart

    const [year, setYear] = useState(currentYear);
    const [month, setMonth] = useState(currentMonth);

    const [chartData, setChartData] = useState([]);
    const [chartLoading, setChartLoading] = useState(true);
    const [chartError, setChartError] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;

    const years = Array.from(
        { length: currentYear - START_YEAR + 1 },
        (_, index) => currentYear - index
    );

    const handleYearChange = (event) => {
        const selectedYear = Number(event.target.value);

        setYear(selectedYear);

        // to prevent future months in current year
        if (selectedYear === currentYear && month > currentMonth) {
            setMonth(currentMonth);
        }
    };

    useEffect(() => {
        const controller = new AbortController();

        const loadChart = async () => {
            try {
                setChartLoading(true);
                setChartError(null);
                setChartData([]);

                const response = await fetch(
                    `${MONTHLY_SUMMARY_API}?month=${monthKey}`,
                    {
                        method: "GET",
                        credentials: "include",
                        signal: controller.signal,
                    }
                );

                // 404 = if that month's data is not present
                if (response.status === 404) {
                    return;
                }

                const data = await response.json();

                if (!response.ok || !data.success) {
                    throw new Error(
                        data.message || "Unable to fetch attendance data."
                    );
                }

                setChartData(normalizeChart(data));
            } catch (err) {
                if (err.name === "AbortError") return;

                console.error("Attendance Chart Error:", err);
                setChartError(err.message || "Something went wrong.");
            } finally {
                if (!controller.signal.aborted) {
                    setChartLoading(false);
                }
            }
        };

        loadChart();

        // to handle frequent Month/year change request
        return () => controller.abort();
    }, [monthKey, reloadKey]);

    const retry = () => setReloadKey((key) => key + 1);

    const hasChartData = chartData.length > 0;

    const statCards = [
        {
            label: "Total Scans Today",
            value: formatValue(summary?.total),
            icon: GraduationCap,
        },
        {
            label: "Present Students",
            value: formatValue(summary?.present),
            icon: CheckCircle2,
        },
        {
            label: "Late Students",
            value: formatValue(summary?.late),
            icon: Clock,
        },
        {
            label: "Absent Students",
            value: formatValue(summary?.absent),
            icon: Users,
        },
        {
            label: "Not Allowed",
            value: formatValue(summary?.notAllowed),
            icon: Ban,
        },
    ];

    return (
        <div className="min-h-full w-full bg-white px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">

            {/* Page Heading */}
            <div className="mb-5 flex items-center gap-3">
                <BarChart3 size={30} className="text-[#04204f]" />

                <h1 className="text-xl font-bold text-[#04204f] sm:text-2xl">
                    Dashboard
                </h1>
            </div>

            {/* Stat Cards */}
            <div className="mb-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
                {statCards.map((item) => {
                    const Icon = item.icon;

                    return (
                        <div
                            key={item.label}
                            className="flex items-center gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm"
                        >
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-slate-100">
                                <Icon size={28} className="text-[#04204f]" />
                            </div>

                            <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-slate-600">
                                    {item.label}
                                </p>

                                <p className="text-2xl font-bold text-[#04204f] sm:text-3xl">
                                    {item.value}
                                </p>
                            </div>
                        </div>
                    );
                })}
            </div>

            {summaryError && (
                <p className="-mt-3 mb-5 text-xs font-semibold text-red-600">
                    {summaryError}
                </p>
            )}

            {/* Attendance Overview */}
            <div className="rounded-xl border border-slate-200 bg-white p-3 shadow-sm sm:p-5">

                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                        <TrendingUp size={22} className="text-[#04204f]" />

                        <h2 className="text-base font-bold text-[#04204f] sm:text-lg">
                            Attendance Overview
                        </h2>
                    </div>

                    <div className="flex items-center gap-2">
                        <SelectBox
                            id="dashboard-month"
                            label="Select month"
                            value={month}
                            onChange={(e) => setMonth(Number(e.target.value))}
                        >
                            {MONTHS.map((name, index) => (
                                <option
                                    key={name}
                                    value={index}
                                    disabled={
                                        year === currentYear &&
                                        index > currentMonth
                                    }
                                >
                                    {name}
                                </option>
                            ))}
                        </SelectBox>

                        <SelectBox
                            id="dashboard-year"
                            label="Select year"
                            value={year}
                            onChange={handleYearChange}
                        >
                            {years.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </SelectBox>
                    </div>
                </div>

                {chartLoading ? (
                    <div className="flex h-[320px] items-center justify-center gap-2 text-sm text-[#04204f]">
                        <LoaderCircle size={22} className="animate-spin" />
                        <span className="font-semibold">
                            Loading attendance...
                        </span>
                    </div>
                ) : chartError ? (
                    <div className="flex h-[320px] flex-col items-center justify-center text-center">
                        <XCircle size={30} className="mb-2 text-red-400" />

                        <p className="text-sm font-semibold text-red-600">
                            {chartError}
                        </p>

                        <button
                            type="button"
                            onClick={retry}
                            className="mt-3 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                        >
                            Try again
                        </button>
                    </div>
                ) : hasChartData ? (
                    <div className="h-[320px] w-full sm:h-[360px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart
                                data={chartData}
                                margin={{ top: 8, right: 16, left: -8, bottom: 0 }}
                            >
                                <CartesianGrid
                                    stroke="#e2e8f0"
                                    strokeDasharray="3 3"
                                />

                                <XAxis
                                    dataKey="label"
                                    tick={{ fontSize: 12, fill: "#475569" }}
                                    tickLine={false}
                                    axisLine={{ stroke: "#cbd5e1" }}
                                    interval="preserveStartEnd"
                                    minTickGap={16}
                                />

                                <YAxis
                                    allowDecimals={false}
                                    domain={[0, "auto"]}
                                    tick={{ fontSize: 12, fill: "#475569" }}
                                    tickLine={false}
                                    axisLine={{ stroke: "#cbd5e1" }}
                                />

                                <Tooltip
                                    contentStyle={{
                                        borderRadius: 8,
                                        border: "1px solid #e2e8f0",
                                        fontSize: 13,
                                    }}
                                />

                                <Legend
                                    verticalAlign="top"
                                    height={36}
                                    iconType="circle"
                                />

                                <Line
                                    type="monotone"
                                    dataKey="present"
                                    name="Present"
                                    stroke={LINE_COLORS.present}
                                    strokeWidth={2.5}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="late"
                                    name="Late"
                                    stroke={LINE_COLORS.late}
                                    strokeWidth={2.5}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="absent"
                                    name="Absent"
                                    stroke={LINE_COLORS.absent}
                                    strokeWidth={2.5}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />

                                <Line
                                    type="monotone"
                                    dataKey="notAllowed"
                                    name="Not Allowed"
                                    stroke={LINE_COLORS.notAllowed}
                                    strokeWidth={2.5}
                                    dot={{ r: 4 }}
                                    activeDot={{ r: 6 }}
                                />
                            </LineChart>
                        </ResponsiveContainer>
                    </div>
                ) : (
                    <div className="flex h-[320px] flex-col items-center justify-center text-center">
                        <CalendarX2 size={34} className="mb-3 text-slate-300" />

                        <p className="text-sm font-semibold text-slate-500 sm:text-base">
                            Data unavailable for this month
                        </p>

                        <p className="mt-1 text-xs text-slate-400">
                            Try selecting a different month or year.
                        </p>
                    </div>
                )}
            </div>
        </div>
    );
};