import pool from "../config/db.js";

export const getDepartments = async (req, res) => {
  const [rows] = await pool.execute(
    `SELECT 
    d.department_id,
    d.department_code,
    d.department_name,
    c.course_id,
    c.course_code,
    c.course_name
    from departments d
    LEFT JOIN courses c
    ON d.department_id = c.department_id
    ORDER BY d.department_id, c.course_id`,
  );

  const departmentMap = new Map();

  for (const row of rows) {
    if (!departmentMap.has(row.department_id)) {
      departmentMap.set(row.department_id, {
        department_id: row.department_id,
        department_name: row.department_name,
        department_code: row.department_code,
        courses: [],
      });
    }

    if (row.course_id !== null) {
      departmentMap.get(row.department_id).courses.push({
        course_id: row.course_id,
        course_name: row.course_name,
        course_code: row.course_code,
      });
    }
  }

  const departments = Array.from(departmentMap.values());

  return res.status(200).json({
    success: true,
    departments,
  });
};
