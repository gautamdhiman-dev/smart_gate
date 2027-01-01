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
    WHERE d.is_active = 1 OR c.is_active = 1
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

export const createDepartment = async (req, res) => {
  const { department_name, department_code } = req.body ?? {};

  if (
    typeof department_name !== "string" ||
    typeof department_code !== "string" ||
    !department_name.trim() ||
    !department_code.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Department name and code are required",
    });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [departmentResult] = await connection.execute(
      `INSERT INTO departments(department_name, department_code)
      VALUES(?, ?)`,
      [department_name, department_code],
    );

    const department_id = departmentResult.insertId;

    await connection.execute(
      `INSERT INTO gate_settings(department_id, course_id)
      VALUES(?, null)`,
      [department_id],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Department created successfully",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if ((error.code = "ER_DUP_ENTRY")) {
      return res.status(409).json({
        success: false,
        message: "Department code already exists",
      });
    }
    throw error;
  } finally {
    connection?.release();
  }
};

export const createCourse = async (req, res) => {
  const { department_id } = req.params;
  const { course_name, course_code } = req.body ?? {};

  if (
    !department_id ||
    !Number.isInteger(Number(department_id)) ||
    Number(department_id) <= 0 ||
    typeof course_name !== "string" ||
    !course_name.trim() ||
    typeof course_code !== "string" ||
    !course_code.trim()
  ) {
    return res.status(400).json({
      success: false,
      message: "Department ID, course name and course code are required",
    });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [departments] = await connection.execute(
      `SELECT department_id 
      FROM departments
      WHERE is_active = 1
      LIMIT 1`,
    );

    if (departments.length === 0) {
      await connection.rollback();
      return res.status(404).json({
        success: false,
        message: "Active department not found",
      });
    }

    const [courseResult] = await connection.execute(
      `INSERT INTO courses
      (department_id, course_name, course_code)
      VALUES(?, ?, ?)`,
      [Number(department_id), course_name.trim(), course_code.trim()],
    );

    const courseId = courseResult.insertId;

    await connection.execute(
      `INSERT INTO gate_settings
       (department_id, course_id)
       VALUES(?, ?)`,
      [Number(department_id), Number(courseId)],
    );

    await connection.commit();

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    if (error.code === "ER_DUP_ENTRY") {
      return res.status(409).json({
        success: false,
        message: "Course code already exists",
      });
    }
    throw error;
  } finally {
    connection?.release();
  }
};

export const deleteCourse = async (req, res) => {
  const { courseId } = req.params;

  if (!courseId || !/^[1-9]\d*$/.test(courseId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid course ID",
    });
  }

  const [courses] = await pool.execute(
    `SELECT course_id, is_active
    FROM courses
    WHERE course_id = ?`,
    [courseId],
  );

  if (courses.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Course not found",
    });
  }

  if (!courses[0].is_active) {
    return res.status(400).json({
      success: false,
      message: "Course is already inactive",
    });
  }

  await pool.execute(
    `UPDATE courses
    SET is_active = 0
    WHERE course_id = ?`,
    [courseId],
  );

  return res.status(200).json({
    success: true,
    message: "Course deleted successfully",
  });
};

export const deleteDepartment = async (req, res) => {
  const { departmentId } = req.params;

  if (!departmentId || !/^[1-9]\d*$/.test(departmentId)) {
    return res.status(400).json({
      success: false,
      message: "Invalid department ID",
    });
  }

  let connection;

  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();

    const [departments] = await connection.execute(
      `SELECT department_id, is_active
      FROM departments
      WHERE department_id = ?`,
      [departmentId],
    );

    if (departments.length === 0) {
      await connection.rollback();

      return res.status(404).json({
        success: false,
        message: "Department not found",
      });
    }

    if (!departments[0].is_active) {
      await connection.rollback();

      return res.status(400).json({
        success: false,
        message: "Department is already inactive",
      });
    }

    await connection.execute(
      `UPDATE departments
      SET is_active = 0
      WHERE department_id = ?`,
      [departmentId],
    );

    await connection.execute(
      `UPDATE courses
      SET is_active = 0
      WHERE department_id = ?`,
      [departmentId],
    );

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Department and its courses deleted successfully",
    });
  } catch (error) {
    if (connection) {
      await connection.rollback();
    }

    throw error;
  } finally {
    connection?.release();
  }
};
