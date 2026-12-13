import {
    Users,
    GraduationCap,
    ArrowRight,
    LoaderCircle
} from "lucide-react";

import { useStudents } from "../context/StudentsContext";
import { toast } from "react-toastify";

const departments = [
    {
        name: "BCA",
        fullName: "Bachelor of Computer Applications",
    },
    {
        name: "BCA-AI",
        fullName: "Bachelor of Computer Applications - AI",
    },
    {
        name: "BCA-CTIS",
        fullName: "Bachelor of Computer Applications - CTIS",
    },
    {
        name: "MCA",
        fullName: "Master of Computer Applications",
    },
    {
        name: "BBA",
        fullName: "Bachelor of Business Administration",
    },
    {
        name: "MBA",
        fullName: "Master of Business Administration",
    },
];

export const ManageStudents = () => {

    const {
        loading,
        error,
        loadStudents
    } = useStudents();

    const handleDepartmentClick = async (department) => {
        try {
            const studentsData = await loadStudents(department);

            console.log(`${department} students:`, studentsData);

            toast.success(`${department} students loaded successfully!`);
        } catch (err) {
            console.error("Department students fetch failed:", err);

            toast.error(`Failed to load ${department} students. Please try again.`);
        }
    };

    return (
        <div className="min-h-full w-full bg-white px-6 py-8 sm:px-8 lg:px-10">

            {/* Page Heading */}
            <div className="mb-6 flex items-center gap-4 border-b border-[#f2b632] pb-3">
                <Users
                    size={38}
                    strokeWidth={2.5}
                    className="shrink-0 text-[#04204f]"
                />

                <h1 className="text-2xl font-bold text-[#04204f] sm:text-3xl">
                    Manage Students
                </h1>
            </div>

            {/* Subtitle */}
            <p className="mb-6 text-lg font-semibold text-slate-500">
                Select a Department to view students
            </p>

            {/* Department Cards */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">

                {departments.map((department) => {

                    const isLoading = loading[department.name];
                    const departmentError = error[department.name];

                    return (
                        <button
                            type="button"
                            key={department.name}
                            disabled={isLoading}
                            onClick={() => handleDepartmentClick(department.name)}
                            className="group flex min-h-[125px] w-full items-center gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-4 text-left shadow-sm transition-colors duration-200 hover:border-[#f2b632] disabled:cursor-wait disabled:opacity-70 sm:px-6"
                        >

                            {/* Graduation Icon */}
                            <div className="flex shrink-0 items-center justify-center">
                                <GraduationCap
                                    size={62}
                                    strokeWidth={1.8}
                                    className="text-[#04204f]"
                                    fill="#04204f"
                                />
                            </div>

                            {/* Vertical Divider */}
                            <div className="h-14 w-px shrink-0 bg-slate-300" />

                            {/* Department Details */}
                            <div className="min-w-0 flex-1">

                                <h2 className="mb-1 text-lg font-bold text-[#04204f] sm:text-xl">
                                    {department.name}
                                </h2>

                                <p className="text-xs font-semibold leading-5 text-slate-500 sm:text-sm">
                                    {department.fullName}
                                </p>

                                {isLoading && (
                                    <p className="mt-1 text-xs font-medium text-[#04204f]">
                                        Loading students...
                                    </p>
                                )}


                            </div>

                            {/* Arrow / Loader */}
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#04204f] text-white transition-colors duration-200 group-hover:bg-[#f2b632] group-hover:text-[#04204f]">

                                {isLoading ? (
                                    <LoaderCircle
                                        size={21}
                                        className="animate-spin"
                                    />
                                ) : (
                                    <ArrowRight
                                        size={21}
                                        strokeWidth={2.5}
                                    />
                                )}

                            </div>

                        </button>
                    );
                })}

            </div>
        </div>
    );
};