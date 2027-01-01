import {
  adminLogin,
  studentLogin,
  teacherLogin,
  checkMe,
  logout,
} from "./auth.controller.js";

import {
  uploadStudents,
  insertStudents,
  getStudents,
  getStudentsbyRollNumber,
  getStudentAttendance,
  updateLateAllowanceCount,
  updateStudentStatus,
  updateStudentDetails,
  getStudentTodayAttendanceStatus,
} from "./student.controller.js";

import {
  markAttendance,
  getTodayAttendanceSummary,
  getDepartmentAttendanceSummary,
  getMonthlyAttendanceSummary,
} from "./attendance.controller.js";

import {
  getDepartments,
  createDepartment,
  createCourse,
  deleteCourse,
  deleteDepartment
} from "./department.controller.js";

import {
  getGateSettings,
  updateGateSettings,
} from "./gateSettings.controller.js";

export default {
  adminLogin,
  studentLogin,
  teacherLogin,
  uploadStudents,
  insertStudents,
  checkMe,
  logout,
  getStudents,
  getStudentsbyRollNumber,
  getStudentAttendance,
  markAttendance,
  getTodayAttendanceSummary,
  getDepartmentAttendanceSummary,
  getMonthlyAttendanceSummary,
  updateLateAllowanceCount,
  getDepartments,
  updateStudentStatus,
  updateStudentDetails,
  getGateSettings,
  updateGateSettings,
  getStudentTodayAttendanceStatus,
  createDepartment,
  createCourse,
  deleteCourse,
  deleteDepartment
};
