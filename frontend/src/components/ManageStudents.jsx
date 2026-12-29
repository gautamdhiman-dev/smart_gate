import { useState } from "react";
import { Users, LoaderCircle, Plus } from "lucide-react";
import { toast } from "react-toastify";

import { useStudents } from "../context/StudentsContext";
import { useDepartments } from "../context/DepartmentsContext";
import { DepartmentCard } from "./DepartmentCard";
import { AddDepartmentModal, ConfirmDialog } from "./DepartmentDialogs";

export const ManageStudents = ({
    onDepartmentSelect,
    onCoursesSelect,
    title = "Manage Students",
    subtitle = "Select a Department to view students",
    icon: HeaderIcon = Users,
    loadStudentsOnSelect = true,
    allowManage = true,
}) => {

    const { loading: studentsLoading, loadStudents } = useStudents();

    const {
        departments,
        loading,
        error,
        allCodes,
        reload,
        addDepartment,
        removeDepartment,
    } = useDepartments();

    const [showAdd, setShowAdd] = useState(false);
    const [toDelete, setToDelete] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const handleDepartmentClick = async (department) => {
        if (department.courses.length > 0) {
            onCoursesSelect(department.code);
            return;
        }

        if (!loadStudentsOnSelect) {
            onDepartmentSelect(department.code);
            return;
        }

        try {
            await loadStudents(department.code);
            onDepartmentSelect(department.code);
        } catch (err) {
            console.error("Department students fetch failed:", err);
            toast.error(`Failed to load ${department.code} students.`);
        }
    };

    const handleConfirmDelete = async () => {
        try {
            setDeleting(true);

            await removeDepartment(toDelete.code);

            toast.success(`${toDelete.code} removed.`);
            setToDelete(null);
        } catch (err) {
            console.error("Remove department failed:", err);
            toast.error(err.message || "Unable to remove department.");
        } finally {
            setDeleting(false);
        }
    };

    return (
        <div className="min-h-full w-full bg-white px-6 py-8 sm:px-8 lg:px-10">

            {/* Page Heading */}
            <div className="mb-6 flex items-center gap-4 border-b border-[#f2b632] pb-3">
                <HeaderIcon
                    size={38}
                    strokeWidth={2.5}
                    className="shrink-0 text-[#04204f]"
                />

                <h1 className="text-2xl font-bold text-[#04204f] sm:text-3xl">
                    {title}
                </h1>
            </div>

            {/* Subtitle */}
            <p className="mb-6 text-lg font-semibold text-slate-500">
                {subtitle}
            </p>

            {loading ? (
                <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-10 text-sm text-[#04204f]">
                    <LoaderCircle size={20} className="animate-spin" />
                    <span className="font-semibold">Loading departments...</span>
                </div>

            ) : error ? (
                <div className="rounded-xl border border-red-200 bg-red-50 p-5 text-center">
                    <p className="text-sm font-semibold text-red-600">
                        {error}
                    </p>

                    <button
                        type="button"
                        onClick={reload}
                        className="mt-3 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
                    >
                        Try again
                    </button>
                </div>

            ) : (
                <>
                    {departments.length > 0 ? (
                        <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
                            {departments.map((department) => (
                                <DepartmentCard
                                    key={department.code}
                                    code={department.code}
                                    courseName={department.courseName}
                                    loading={Boolean(studentsLoading[department.code])}
                                    deleting={deleting && toDelete?.code === department.code}
                                    onClick={() => handleDepartmentClick(department)}
                                    onDelete={allowManage ? () => setToDelete(department) : undefined}
                                />
                            ))}
                        </div>
                    ) : (
                        <p className="rounded-xl bg-slate-50 py-10 text-center text-sm font-semibold text-slate-500">
                            No departments added yet.
                        </p>
                    )}

                    {/* Add Department */}
                    {allowManage && (
                    <div className="mt-6 flex justify-end">
                        <button
                            type="button"
                            onClick={() => setShowAdd(true)}
                            className="flex items-center gap-2 rounded-lg bg-[#04204f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f]"
                        >
                            <Plus size={18} />
                            Add Department
                        </button>
                    </div>
                    )}
                </>
            )}

            {showAdd && (
                <AddDepartmentModal
                    title="Add Department"
                    existingCodes={allCodes}
                    onSubmit={async (values) => {
                        await addDepartment(values);
                        toast.success(`${values.code} added.`);
                    }}
                    onClose={() => setShowAdd(false)}
                />
            )}

            {toDelete && (
                <ConfirmDialog
                    title={`Remove ${toDelete.code}?`}
                    message={
                        toDelete.courses.length > 0
                            ? `${toDelete.code} and its ${toDelete.courses.length} course(s) will be removed.`
                            : `${toDelete.code} will be removed.`
                    }
                    loading={deleting}
                    onConfirm={handleConfirmDelete}
                    onCancel={() => setToDelete(null)}
                />
            )}
        </div>
    );
};