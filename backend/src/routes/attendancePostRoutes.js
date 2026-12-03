import express from "express";

import {
    adminMarkBulkStudentAttendanceCont,
    adminMarkStudentAttendanceCont,
    markBulkStudentAttendanceCont,
    markStudentAttendanceCont
} from "../controller/attendanceController.js";

import teacherAuthMildleware from "../mildleware/teacherAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";

const router = express.Router();

// ========================================
// TEACHER ATTENDANCE ROUTES
// ========================================

// Mark one student
router.post(
    "/teacher/mark-attendance",
    teacherAuthMildleware,
    markStudentAttendanceCont
);

// Mark multiple students
router.post(
    "/teacher/mark-bulk-attendance",
    teacherAuthMildleware,
    markBulkStudentAttendanceCont
);


// ========================================
// ADMIN ATTENDANCE ROUTES
// ========================================

// Admin marks one student
router.post(
    "/admin/mark-attendance",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    adminMarkStudentAttendanceCont
);

// Admin marks multiple students
router.post(
    "/admin/mark-bulk-attendance",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    adminMarkBulkStudentAttendanceCont
);
export default router;