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
} from "./student.controller.js";

import {
  markAttendance,
  getTodayAttendanceSummary,
  getDepartmentAttendanceSummary,
  getMonthlyAttendanceSummary,
} from "./attendance.controller.js";

import { getDepartments } from "./department.controller.js";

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
};
