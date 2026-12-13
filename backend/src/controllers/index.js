import {
  adminLogin,
  studentLogin,
  teacherLogin,
  checkMe,
  logout,
} from "./auth.controller.js";
import { uploadStudents, insertStudents } from "./student.controller.js";
export default {
  adminLogin,
  studentLogin,
  teacherLogin,
  uploadStudents,
  insertStudents,
  checkMe,
  logout,
};
