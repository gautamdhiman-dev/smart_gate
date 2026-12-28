import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Home,
  ChevronRight,
  GraduationCap,
  Filter,
  CalendarDays,
  Users,
  RotateCcw,
  Search,
  LoaderCircle,
} from "lucide-react";
import { toast } from "react-toastify";

import { useStudents } from "../context/StudentsContext";
import { useDepartments } from "../context/DepartmentsContext";

export const DepartmentStudents = ({
  department,
  onBack,
  onOpenCourses,
  onStudentSelect,

  selectedSemester,
  setSelectedSemester,

  selectedSection,
  setSelectedSection,

  appliedFilters,
  setAppliedFilters,
}) => {

  const {
    students,
    loading,
    error,
    fetchedDepartments,
    loadStudents,
  } = useStudents();

  const {
    findDepartment,
    loading: departmentsLoading,
  } = useDepartments();

  const [loadingRollNumber, setLoadingRollNumber] = useState(null);

  const departmentName = decodeURIComponent(department || "");

  const found = findDepartment(departmentName);
  const departmentInfo = found?.department;

  const courseGroup =
    found?.parent ??
    (departmentInfo?.courses?.length > 0 ? departmentInfo : null);

  const departmentStudents = students[departmentName] || [];
  const isLoading = loading[departmentName];

  useEffect(() => {
    if (!departmentInfo) return;

    if (!fetchedDepartments[departmentName]) {
      loadStudents(
        found?.parent ? found.parent.code : departmentName,
        found?.parent ? departmentName : null
      ).catch((err) => {
        console.error("Failed to load department students:", err);
        toast.error(`Failed to load ${departmentName} students.`);
      });
    }
  }, [
    departmentName,
    departmentInfo,
    fetchedDepartments,
    loadStudents,
  ]);

  const filteredStudents = useMemo(() => {
    if (!appliedFilters.semester || !appliedFilters.section) {
      return [];
    }

    return departmentStudents.filter((student) => {
      const semesterMatches =
        String(student.semester) === appliedFilters.semester;

      const sectionMatches =
        String(student.section).toUpperCase() ===
        appliedFilters.section;

      return semesterMatches && sectionMatches;
    });
  }, [departmentStudents, appliedFilters]);

  const handleApplyFilters = () => {
    if (!selectedSemester || !selectedSection) {
      toast.warning("Please select both semester and section.");
      return;
    }

    setAppliedFilters({
      semester: selectedSemester,
      section: selectedSection,
    });
  };

  const handleResetFilters = () => {
    setSelectedSemester("");
    setSelectedSection("");

    setAppliedFilters({
      semester: "",
      section: "",
    });
  };

  const handleViewStudent = async (student) => {
    const rollNumber = student.roll_number;

    try {
      setLoadingRollNumber(rollNumber);

      const response = await fetch(
        `http://localhost:3000/api/students/${encodeURIComponent(rollNumber)}`,
        {
          method: "GET",
          credentials: "include",
        }
      );

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(
          data.message || "Unable to fetch student details."
        );
      }

      onStudentSelect(data.student);

    } catch (error) {
      console.error("Student Details Error:", error);
      toast.error(error.message || "Something went wrong.");
    } finally {
      setLoadingRollNumber(null);
    }
  };

  if (departmentsLoading) {
    return (
      <div className="flex items-center justify-center gap-2 p-10 text-sm text-[#04204f]">
        <LoaderCircle size={20} className="animate-spin" />
        <span className="font-semibold">Loading...</span>
      </div>
    );
  }

  if (!departmentInfo) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-[#04204f]">
          Department not found
        </h2>

        <Link
          to="/admin/students"
          className="mt-4 inline-block font-semibold text-[#04204f] underline"
        >
          Back to Manage Students
        </Link>
      </div>
    );
  }


  return (
    <div className="min-h-full w-full bg-white px-3 py-4 sm:px-5 sm:py-5 lg:px-7 lg:py-6">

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

        {courseGroup && (
          <>
            <ChevronRight size={15} className="text-slate-400" />

            <button
              type="button"
              onClick={() => onOpenCourses?.(courseGroup.code)}
              className="font-semibold transition hover:text-[#f2b632]"
            >
              {courseGroup.code} Courses
            </button>
          </>
        )}

        <ChevronRight size={15} className="text-slate-400" />

        <span className="font-bold">{departmentName}</span>
      </div>

      {/* Department Information */}
      <div className="mb-5 flex min-h-[90px] items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm sm:px-5">

        <GraduationCap
          size={46}
          strokeWidth={1.8}
          fill="#04204f"
          className="shrink-0 text-[#04204f]"
        />

        <div className="h-12 w-px shrink-0 bg-slate-300" />

        <div className="min-w-0">
          <h1 className="text-lg font-bold text-[#04204f] sm:text-xl">
            {departmentName}
          </h1>

          <p className="mt-1 text-xs font-semibold text-slate-500 sm:text-sm">
            {departmentInfo.courseName}
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">

        <div className="mb-4 flex items-center gap-2">
          <Filter
            size={21}
            fill="#04204f"
            className="text-[#04204f]"
          />

          <h2 className="text-base font-bold text-[#04204f] sm:text-lg">
            Select Filters
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">

          {/* Semester */}
          <div className="min-w-0">
            <label
              htmlFor="semester"
              className="mb-2 block text-sm font-bold text-[#04204f]"
            >
              Select Semester
            </label>

            <div className="relative">
              <CalendarDays
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#04204f]"
              />

              <select
                id="semester"
                value={selectedSemester}
                onChange={(e) => setSelectedSemester(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-slate-600 outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20"
              >
                <option value="">Choose Semester</option>

                {[1, 2, 3, 4, 5, 6].map((semester) => (
                  <option key={semester} value={String(semester)}>
                    Semester {semester}
                  </option>
                ))}
              </select>

              <ChevronRight
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-[#04204f]"
              />
            </div>
          </div>

          {/* Section */}
          <div className="min-w-0 md:border-l md:border-slate-200 md:pl-5">
            <label
              htmlFor="section"
              className="mb-2 block text-sm font-bold text-[#04204f]"
            >
              Select Section
            </label>

            <div className="relative">
              <Users
                size={18}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[#04204f]"
              />

              <select
                id="section"
                value={selectedSection}
                onChange={(e) => setSelectedSection(e.target.value)}
                className="w-full appearance-none rounded-lg border border-slate-300 bg-white py-3 pl-10 pr-10 text-sm font-semibold text-slate-600 outline-none transition focus:border-[#f2b632] focus:ring-2 focus:ring-[#f2b632]/20"
              >
                <option value="">Choose Section</option>
                <option value="A">Section A</option>
                <option value="B">Section B</option>
              </select>

              <ChevronRight
                size={17}
                className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 rotate-90 text-[#04204f]"
              />
            </div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">

          <button
            type="button"
            onClick={handleResetFilters}
            className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-4 py-2.5 text-sm font-bold text-[#04204f] transition hover:bg-slate-50"
          >
            <RotateCcw size={16} />
            Reset
          </button>

          <button
            type="button"
            onClick={handleApplyFilters}
            disabled={isLoading}
            className="flex items-center justify-center gap-2 rounded-lg bg-[#04204f] px-5 py-2.5 text-sm font-bold text-white transition hover:bg-[#f2b632] hover:text-[#04204f] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Search size={16} />
            Apply Filters
          </button>
        </div>
      </div>

      {/* Student Results */}
      <div className="mt-5">

        {isLoading ? (
          <div className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 py-8 text-sm text-[#04204f]">
            <LoaderCircle size={20} className="animate-spin" />
            <span className="font-semibold">Loading students...</span>
          </div>

        ) : error[departmentName] ? (
          <p className="rounded-xl border border-red-200 bg-red-50 p-4 text-center text-sm font-semibold text-red-600">
            Unable to load students. Please try again.
          </p>

        ) : appliedFilters.semester && appliedFilters.section ? (


          <div className="rounded-xl border border-slate-200 p-3 sm:p-4">

            <div className="mb-3 flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="text-base font-bold text-[#04204f] sm:text-lg">
                {departmentName} Students
              </h2>

              <p className="text-xs font-semibold text-slate-500 sm:text-sm">
                Semester {appliedFilters.semester} · Section {appliedFilters.section}
              </p>
            </div>

            <p className="mb-3 text-xs font-semibold text-slate-500 sm:text-sm">
              {filteredStudents.length} student(s) found
            </p>

            {filteredStudents.length > 0 ? (
              <div className="overflow-x-auto rounded-lg">
                <table className="w-full min-w-[500px] border-collapse text-left text-sm">

                  <thead>
                    <tr className="bg-[#04204f] text-white">
                      <th className="whitespace-nowrap px-3 py-3">S. No.</th>
                      <th className="whitespace-nowrap px-3 py-3">Roll Number</th>
                      <th className="whitespace-nowrap px-3 py-3">Student Name</th>
                      <th className="whitespace-nowrap px-3 py-3 text-center">Action</th>
                    </tr>
                  </thead>

                  <tbody>
                    {filteredStudents.map((student, index) => (
                      <tr
                        key={student.id || student.roll_number || index}
                        className="border-b border-slate-200 transition hover:bg-slate-50"
                      >
                        <td className="whitespace-nowrap px-3 py-3">
                          {index + 1}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 font-medium">
                          {student.roll_number}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 font-semibold text-[#04204f]">
                          {student.name}
                        </td>

                        <td className="whitespace-nowrap px-3 py-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleViewStudent(student)}
                            disabled={loadingRollNumber !== null}
                            className="inline-flex items-center gap-1 font-bold text-[#04204f] transition hover:text-[#d99b00] disabled:opacity-50"
                          >
                            {loadingRollNumber === (student.roll_number)
                              ? "Loading..."
                              : "View →"}
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>

                </table>
              </div>

            ) : (
              <p className="rounded-lg bg-slate-50 py-6 text-center text-sm font-semibold text-slate-500">
                No students found for the selected semester and section.
              </p>
            )}
          </div>
        ) : (
          <p className="py-6 text-center text-sm font-medium text-slate-400">
            Select a semester and section, then click Apply Filters.
          </p>
        )}
      </div>
    </div>
  );
};