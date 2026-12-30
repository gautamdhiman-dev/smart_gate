import pool from "../config/db.js";

export const getGateSettings = async (req, res) => {
  const { department, course } = req.query;

  if (!department) {
    return res.status(400).json({
      success: false,
      message: "Department is required",
    });
  }

  const [departments] = await pool.execute(
    `SELECT d.department_id, d.department_code,
    c.course_id, c.course_code
    FROM  departments d
    LEFT JOIN courses c
    ON d.department_id = c.department_id
    WHERE d.department_code = ?
    AND ((? IS NULL AND c.course_id IS NULL) 
    OR c.course_code = ?)`,
    [department, course ?? null, course ?? null],
  );

  if (departments.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Invalid department or course combination",
    });
  }

  const selectedDepartment = departments[0];

  const [settings] = await pool.execute(
    `SELECT gate_setting_id,
      late_entry_time,
      absence_marking_time,
      distance_threshold_km,
      allowance_within_threshold,
      allowance_beyond_threshold
      FROM gate_settings
      WHERE department_id = ?
      AND ((? IS NULL AND course_id IS NULL)
      OR course_id = ?)`,
    [
      selectedDepartment.department_id,
      selectedDepartment.course_id,
      selectedDepartment.course_id,
    ],
  );

  if (settings.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Gate settings not found",
    });
  }

  return res.status(200).json({
    success: true,
    message: "Gate settings fetched successfully",
    data: {
      department: selectedDepartment.department_code,
      course: selectedDepartment.course_code,
      ...settings[0],
    },
  });
};

export const updateGateSettings = async (req, res) => {
  const { department, course } = req.query;
  const  updates  = req.body?.updates ?? {};

  if (!department) {
    return res.status(400).json({
      success: false,
      message: "Department is required",
    });
  }

  const fields = Object.keys(updates);

  if (fields.length === 0) {
    return res.status(400).json({
      success: false,
      message: "Please provide at least one field to update",
    });
  }

  const allowedFields = [
    "late_entry_time",
    "absence_marking_time",
    "distance_threshold_km",
    "allowance_within_threshold",
    "allowance_beyond_threshold",
  ];

  const invalidFields = fields.filter(
    (field) => !allowedFields.includes(field),
  );

  if (invalidFields.length > 0) {
    return res.status(400).json({
      success: false,
      message: "Invalid fields provided",
      invalidFields,
    });
  }

  const errors = [];

  const timeRegex = /^([01]\d|2[0-3]):([0-5]\d):([0-5]\d)$/;

  if ("late_entry_time" in updates) {
    if (
      typeof updates.late_entry_time !== "string" ||
      !timeRegex.test(updates.late_entry_time)
    ) {
      errors.push("Late entry time must be in HH:MM:SS format");
    }
  }

  if ("absence_marking_time" in updates) {
    if (
      typeof updates.absence_marking_time !== "string" ||
      !timeRegex.test(updates.absence_marking_time)
    ) {
      errors.push("Absence marking time must be in HH:MM:SS format");
    }
  }

  if ("distance_threshold_km" in updates) {
    const distance = updates.distance_threshold_km;

    if (
      typeof distance !== "number" ||
      !Number.isFinite(distance) ||
      distance < 0
    ) {
      errors.push("Distance threshold must be a non-negative number");
    }
  }

  if ("allowance_within_threshold" in updates) {
    if (
      !Number.isInteger(updates.allowance_within_threshold) ||
      updates.allowance_within_threshold < 0
    ) {
      errors.push("Allowance within threshold must be a non-negative integer");
    }
  }

  if ("allowance_beyond_threshold" in updates) {
    if (
      !Number.isInteger(updates.allowance_beyond_threshold) ||
      updates.allowance_beyond_threshold < 0
    ) {
      errors.push("Allowance beyond threshold must be a non-negative integer");
    }
  }

  if (errors.length > 0) {
    return res.status(400).json({
      success: false,
      errors,
    });
  }

  const [departments] = await pool.execute(
    `SELECT d.department_id, d.department_code,
    c.course_id, c.course_code
    FROM departments d
    LEFT JOIN courses c
    ON d.department_id = c.department_id
    WHERE d.department_code = ?
    AND ((? IS NULL AND c.course_id IS NULL)
    OR c.course_code = ?)`,
    [department, course ?? null, course ?? null],
  );

  if (departments.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Invalid department or course combination",
    });
  }

  const selectedDepartment = departments[0];

  const [existingSettings] = await pool.execute(
    `SELECT gate_setting_id
    FROM gate_settings
    WHERE department_id = ?
    AND ((? IS NULL AND course_id IS NULL)
    OR course_id = ?)`,
    [
      selectedDepartment.department_id,
      selectedDepartment.course_id,
      selectedDepartment.course_id,
    ],
  );

  if (existingSettings.length === 0) {
    return res.status(404).json({
      success: false,
      message: "Gate settings not found",
    });
  }

  const connection = await pool.getConnection();

  try {
    await connection.beginTransaction();
    const values = Object.values(updates);

    const setClause = fields.map((field) => `${field} = ?`).join(", ");

    await connection.execute(
      `UPDATE gate_settings
    SET ${setClause}
    WHERE gate_setting_id = ?`,
      [...values, existingSettings[0].gate_setting_id],
    );
    const allowanceFields = [
      "distance_threshold_km",
      "allowance_within_threshold",
      "allowance_beyond_threshold",
    ];
    const shouldUpdateAllowances = fields.some((field) =>
      allowanceFields.includes(field),
    );

    if (shouldUpdateAllowances) {
      await connection.execute(
        `UPDATE students s
     JOIN gate_settings gs
       ON gs.gate_setting_id = ?
     SET s.late_allowance =
       CASE
         WHEN s.distance_from_college_km <= gs.distance_threshold_km
         THEN gs.allowance_within_threshold
         ELSE gs.allowance_beyond_threshold
       END
     WHERE s.department_id = ?
     AND (
       (? IS NULL AND s.course_id IS NULL)
       OR s.course_id = ?
     )`,
        [
          existingSettings[0].gate_setting_id,
          selectedDepartment.department_id,
          selectedDepartment.course_id,
          selectedDepartment.course_id,
        ],
      );
    }

    await connection.commit();

    return res.status(200).json({
      success: true,
      message: "Gate settings updated successfully",
    });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};
