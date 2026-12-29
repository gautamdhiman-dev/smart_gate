import {
  createContext,
  useContext,
  useState,
  useRef
} from "react";

const StudentsContext = createContext(null);

export const StudentsProvider = ({ children }) => {

  const [students, setStudents] = useState({});

  const [loading, setLoading] = useState({});
  const [error, setError] = useState({});
  const [fetchedDepartments, setFetchedDepartments] = useState({});

  // Prevent duplicate requests
  const requestStarted = useRef(new Map());

  const loadStudents = async (department, course = null) => {

    const key = course || department;

    // Return cached data if already fetched
    if (fetchedDepartments[key]) {
      return students[key];
    }

    // Return existing request if already running
    if (requestStarted.current.has(key)) {
      return requestStarted.current.get(key);
    }

    const request = (async () => {
      try {
        setLoading((prev) => ({
          ...prev,
          [key]: true
        }));

        setError((prev) => ({
          ...prev,
          [key]: null
        }));

        const params = new URLSearchParams({ department });

        if (course) {
          params.set("course", course);
        }

        const response = await fetch(
          `http://localhost:3000/api/students?${params.toString()}`,
          {
            method: "GET",
            credentials: "include"
          }
        );

        if (!response.ok) {
          throw new Error("Failed to fetch students");
        }

        const data = await response.json();

        setStudents((prev) => ({
          ...prev,
          [key]: data.students
        }));

        setFetchedDepartments((prev) => ({
          ...prev,
          [key]: true
        }));
        console.log(data.students)

        return data.students;

      } catch (err) {
        console.error(err);

        setError((prev) => ({
          ...prev,
          [key]: err.message
        }));

        throw err;

      } finally {
        setLoading((prev) => ({
          ...prev,
          [key]: false
        }));

        requestStarted.current.delete(key);
      }
    })();

    requestStarted.current.set(key, request);

    return request;
  };

  // to handle cache, after student detail updated
  const clearStudentsCache = () => {
    setStudents({});
    setFetchedDepartments({});
    setError({});
  };

  return (
    <StudentsContext.Provider
      value={{
        students,
        loading,
        error,
        fetchedDepartments,
        loadStudents,
        clearStudentsCache
      }}
    >
      {children}
    </StudentsContext.Provider>
  );
};

export const useStudents = () => {
  return useContext(StudentsContext);
};
