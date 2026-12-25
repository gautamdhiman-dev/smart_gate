import { useState } from "react";
import { Link } from "react-router-dom";
import { Home, ChevronRight, Users, LoaderCircle, Plus } from "lucide-react";
import { toast } from "react-toastify";

import { useStudents } from "../context/StudentsContext";
import { useDepartments } from "../context/DepartmentsContext";
import { DepartmentCard } from "./DepartmentCard";
import { AddDepartmentModal, ConfirmDialog } from "./DepartmentDialogs";

export const DepartmentCourses = ({ department, onBack, onCourseSelect }) => {

    const { loading: studentsLoading, loadStudents } = useStudents();

    const {
        loading,
        error,
        allCodes,
        reload,
        findDepartment,
        addCourse,
        removeCourse,
    } = useDepartments();

    const [showAdd, setShowAdd] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const found = findDepartment(department);
    const parent = found && !found.parent ? found.department : null;

    const cards = parent
        ? [
            { code: parent.code, courseName: parent.courseName, isCourse: false },
            ...parent.courses.map((course) => ({ ...course, isCourse: true })),
        ]
        : [];

    const handleCardClick = async (card) => {
        try {
            await loadStudents(card.code);
            onCourseSelect(card.code);
        } catch (err) {
            console.error("Course students fetch failed:", err);
            toast.error(`Failed to load ${card.code} students.`);
        }
    };

    const handleConfirmDelete = async () => {
        try {
            setDeleting(true);

            const wasLastCourse = parent.courses.length === 1;

            await removeCourse(parent.code, toDelete.code);

            toast.success(`${toDelete.code} removed.`);
            setToDelete(null);

            // Courses khatam ho gaye to is screen ki zaroorat nahi
            if (wasLastCourse) onBack();
        } catch (err) {
            console.error("Remove course failed:", err);
            toast.error(err.message || "Unable to remove course.");
        } finally {
            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#04204f]">
                <LoaderCircle size={20} className="animate-spin" />
                <span className="font-semibold">Loading courses...</span>
            </div>
        );
    }

    if (error) {
        return (
            <div className="p-8 text-center">
                <p className="text-sm font-semibold text-red-600">{error}</p>

                <button
                    type="button"
                    onClick={reload}
                    className="mt-3 rounded-lg border border-slate-200 px-4 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                >
                    Try again
                </button>
            </div>
        );
    }

    if (!parent) {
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
                    Back to Manage Students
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
                    Manage Students
                </button>

                <ChevronRight size={15} className="text-slate-400" />

                <span className="font-bold">{parent.code} Courses</span>
            </div>

            {/* Page Heading */}
            <div className="mb-6 flex items-center gap-4 border-b border-[#f2b632] pb-3">
                <Users
                    size={38}
                    strokeWidth={2.5}
                    className="shrink-0 text-[#04204f]"
                />

                <h1 className="text-2xl font-bold text-[#04204f] sm:text-3xl">
                    {parent.code} Courses
                </h1>
            </div>

            <p className="mb-6 text-lg font-semibold text-slate-500">
                Select a Course to view students
            </p>

            {/* Cards */}
            <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                {cards.map((card) => (
                    <DepartmentCard
                        key={card.code}
                        code={card.code}
                        courseName={card.courseName}
                        loading={Boolean(studentsLoading[card.code])}
                        deleting={deleting && toDelete?.code === card.code}
                        onClick={() => handleCardClick(card)}
                        // Department ka apna card yahan se remove nahi hoga
                        onDelete={card.isCourse ? () => setToDelete(card) : undefined}
                    />
                ))}
            </div>

            {/* Add Course */}
            <div className="mt-6 flex justify-end">
                <button
                    type="button"
                    onClick={() => setShowAdd(true)}
                    className="flex items-center gap-2 rounded-lg bg-[#04204f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
                >
                    <Plus size={18} />
                    Add Course
                </button>
            </div>

            {showAdd && (
                <AddDepartmentModal
                    title={`Add Course to ${parent.code}`}
                    existingCodes={allCodes}
                    onSubmit={async (values) => {
                        await addCourse(parent.code, values);
                        toast.success(`${values.code} added.`);
                    }}
                    onClose={() => setShowAdd(false)}
                />
            )}

            {toDelete && (
                <ConfirmDialog
                    title={`Remove ${toDelete.code}?`}
                    message={`${toDelete.code} will be removed from ${parent.code}.`}
                    loading={deleting}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setToDelete(null)}
                />
            )}
        </div>
    );
};