import {
    createContext,
    useCallback,
    useContext,
    useEffect,
    useMemo,
    useState,
} from "react";

const DEPARTMENTS_API = "http://localhost:3000/api/departments";

const DepartmentsContext = createContext(null);

const normalizeDepartments = (list) =>
    (Array.isArray(list) ? list : []).map((department) => ({
        id: department.department_id,
        code: department.department_code,
        courseName: department.department_name,
        courses: (Array.isArray(department.courses) ? department.courses : []).map(
            (course) => ({
                id: course.course_id,
                code: course.course_code,
                courseName: course.course_name,
            })
        ),
    }));

const request = async (url, options = {}) => {
    const response = await fetch(url, {
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        ...options,
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok || !data.success) {
        throw new Error(data.message || "Something went wrong.");
    }

    return data;
};

export const DepartmentsProvider = ({ children }) => {
    const [departments, setDepartments] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState(null);

    const loadDepartments = useCallback(async ({ silent = false, signal } = {}) => {
        try {
            if (!silent) {
                setLoading(true);
                setError(null);
            }

            const data = await request(DEPARTMENTS_API, {
                method: "GET",
                signal,
            });

            // console.log("dapartment data is: ", data);

            setDepartments(normalizeDepartments(data.departments));
        } catch (err) {
            if (err.name === "AbortError") return;

            console.error("Departments Error:", err);

            if (!silent) {
                setError(err.message || "Unable to load departments.");
            }
        } finally {
            if (!signal?.aborted) {
                setLoading(false);
            }
        }
    }, []);

    useEffect(() => {
        const controller = new AbortController();

        loadDepartments({ signal: controller.signal });

        return () => controller.abort();
    }, [loadDepartments]);

    const getDepartmentId = (departmentCode) => {
        const department = departments.find((item) => item.code === departmentCode);

        if (department?.id == null) {
            throw new Error("Department not found.");
        }

        return department.id;
    };

    const getCourseId = (departmentCode, courseCode) => {
        const department = departments.find((item) => item.code === departmentCode);
        const course = department?.courses.find((item) => item.code === courseCode);

        if (course?.id == null) {
            throw new Error("Course not found.");
        }

        return course.id;
    };

    const addDepartment = async ({ code, courseName }) => {
        await request(DEPARTMENTS_API, {
            method: "POST",
            body: JSON.stringify({
                department_name: courseName,
                department_code: code,
            }),
        });

        await loadDepartments({ silent: true });
    };

    const removeDepartment = async (code) => {
        const departmentId = getDepartmentId(code);

        await request(`${DEPARTMENTS_API}/${encodeURIComponent(departmentId)}`, {
            method: "DELETE",
        });

        await loadDepartments({ silent: true });
    };

    const addCourse = async (departmentCode, { code, courseName }) => {
        const departmentId = getDepartmentId(departmentCode);

        await request(
            `${DEPARTMENTS_API}/${encodeURIComponent(departmentId)}/courses`,
            {
                method: "POST",
                body: JSON.stringify({
                    course_name: courseName,
                    course_code: code,
                }),
            }
        );

        await loadDepartments({ silent: true });
    };

    const removeCourse = async (departmentCode, courseCode) => {
        const courseId = getCourseId(departmentCode, courseCode);

        await request(
            `${DEPARTMENTS_API}/courses/${encodeURIComponent(courseId)}`,
            { method: "DELETE" }
        );

        await loadDepartments({ silent: true });
    };

    const findDepartment = useCallback(
        (code) => {
            for (const department of departments) {
                if (department.code === code) {
                    return { department, parent: null };
                }

                const course = department.courses.find(
                    (item) => item.code === code
                );

                if (course) {
                    return {
                        department: { ...course, courses: [] },
                        parent: department,
                    };
                }
            }

            return null;
        },
        [departments]
    );

    const allCodes = useMemo(
        () =>
            departments.flatMap((department) => [
                department.code,
                ...department.courses.map((course) => course.code),
            ]),
        [departments]
    );

    const value = useMemo(
        () => ({
            departments,
            loading,
            error,
            allCodes,
            reload: () => loadDepartments(),
            findDepartment,
            addDepartment,
            removeDepartment,
            addCourse,
            removeCourse,
        }),
        [departments, loading, error, allCodes, findDepartment, loadDepartments]
    );

    return (
        <DepartmentsContext.Provider value={value}>
            {children}
        </DepartmentsContext.Provider>
    );
};

export const useOptionalDepartments = () => useContext(DepartmentsContext);

export const useDepartments = () => {
    const context = useContext(DepartmentsContext);

    if (!context) {
        throw new Error(
            "useDepartments must be used inside a DepartmentsProvider"
        );
    }

    return context;
};