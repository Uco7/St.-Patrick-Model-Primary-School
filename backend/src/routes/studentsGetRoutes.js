import express from "express";

const router = express.Router();

import {
    getAllStudents,
    getMonthlyStudentStatisticsCont,
    getMyAttendanceCont,
    getStudentAcademicPeriodsCont,
    getStudentAgeStatisticsCont,
    getStudentById,
    getStudentGenderStatisticsCont,
    getStudentProfileCont,
    getStudentsByClassStatisticsCont
} from "../controller/studentsController.js";

import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import studentAuthMildleware from "../mildleware/studentAuthMildleware.js";

import {
    getAdminStudentReportCardCont,
    getMyReportCardCont
} from "../controller/studentReportCardController.js";


// ========================================
// GET ALL STUDENTS
// ========================================

router.get(
    "/get/all/students",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAllStudents
);


// ========================================
// GET STUDENT BY ID
// ========================================

router.get(
    "/get/student/:id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentById
);


// ========================================
// STUDENT PROFILE
// ========================================

router.get(
    "/student/profile",
    studentAuthMildleware,
    getStudentProfileCont
);


// ========================================
// STUDENT REPORT CARD
// ========================================

router.get(
    "/student/report-card",
    studentAuthMildleware,
    getMyReportCardCont
);


// ========================================
// STUDENT ATTENDANCE
// ========================================

router.get(
    "/student/attendance",
    studentAuthMildleware,
    getMyAttendanceCont
);


// ========================================
// STUDENT ACADEMIC PERIODS
// ========================================

router.get(
    "/student/academic-periods",
    studentAuthMildleware,
    getStudentAcademicPeriodsCont
);


// ========================================
// STUDENT GENDER STATISTICS
// ========================================

router.get(
    "/students/statistics/gender",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentGenderStatisticsCont
);


// ========================================
// STUDENTS BY CLASS STATISTICS
// ========================================

router.get(
    "/students/statistics/class",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentsByClassStatisticsCont
);


// ========================================
// MONTHLY STUDENT STATISTICS
// ========================================

router.get(
    "/students/statistics/monthly",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getMonthlyStudentStatisticsCont
);


// ========================================
// STUDENT AGE STATISTICS
// ========================================

router.get(
    "/students/statistics/age",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentAgeStatisticsCont
);


// ========================================
// ADMIN GET STUDENT REPORT CARD
// ========================================

router.get(
    "/admin/student/:student_id/report-card",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAdminStudentReportCardCont
);


export default router;