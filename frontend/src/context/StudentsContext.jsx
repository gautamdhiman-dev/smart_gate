import {
  createContext,
  useContext,
  useState,
  useRef
} from "react";

const StudentsContext = createContext(null);

export const StudentsProvider = ({ children }) => {

  // Department-wise students data
  const [students, setStudents] = useState({});

  // Department-wise loading and error states
  const [loading, setLoading] = useState({});
  const [error, setError] = useState({});
  const [fetchedDepartments, setFetchedDepartments] = useState({});

  // Prevent duplicate requests
  const requestStarted = useRef(new Map());

  const loadStudents = async (department) => {

    // Return cached data if already fetched
    if (fetchedDepartments[department]) {
      return students[department];
    }

    // Return existing request if already running
    if (requestStarted.current.has(department)) {
      return requestStarted.current.get(department);
    }

    const request = (async () => {
      try {
        setLoading((prev) => ({
          ...prev,
          [department]: true
        }));

        setError((prev) => ({
          ...prev,
          [department]: null
        }));

        const response = await fetch(
          `http://localhost:3000/api/students?department=${encodeURIComponent(department)}`,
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
          [department]: data.students
        }));

        setFetchedDepartments((prev) => ({
          ...prev,
          [department]: true
        }));
        console.log(data.students)

        return data.students;

      } catch (err) {
        console.error(err);

        setError((prev) => ({
          ...prev,
          [department]: err.message
        }));

        throw err;

      } finally {
        setLoading((prev) => ({
          ...prev,
          [department]: false
        }));

        requestStarted.current.delete(department);
      }
    })();

    requestStarted.current.set(department, request);

    return request;
  };

  return (
    <StudentsContext.Provider
      value={{
        students,
        loading,
        error,
        fetchedDepartments,
        loadStudents
      }}
    >
      {children}
    </StudentsContext.Provider>
  );
};

export const useStudents = () => {
  return useContext(StudentsContext);
};