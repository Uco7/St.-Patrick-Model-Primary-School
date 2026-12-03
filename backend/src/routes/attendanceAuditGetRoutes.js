import express from "express";

import {
    exportSchoolAttendanceAuditCSVCont,
    getAttendanceAuditStatisticsByClassCont,
    getAttendanceAuditStatisticsByTeacherCont,
    getSchoolAttendanceAuditHistoryCont,
    getSchoolAttendanceAuditStatisticsCont,
    getStudentAttendanceAuditHistoryCont
} from "../controller/attendanceAuditController.js";

import teacherAuthMildleware from "../mildleware/teacherAuthMildleware.js";
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";

const router = express.Router();

router.get(
    "/teacher/student/:student_id/attendance/audit-history",
    teacherAuthMildleware,
    getStudentAttendanceAuditHistoryCont
);
router.get(
    "/admin/attendance/audit-history",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getSchoolAttendanceAuditHistoryCont
);
router.get(
    "/admin/attendance/audit-statistics/logs",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getSchoolAttendanceAuditStatisticsCont
);
router.get(
    "/admin/attendance/audit-statistics/logs/by-teacher",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAttendanceAuditStatisticsByTeacherCont
);
router.get(
    "/admin/attendance/audit-statistics/by-class",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAttendanceAuditStatisticsByClassCont
);
router.get(
    "/attendance/audit-history/export/csv",
   adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    exportSchoolAttendanceAuditCSVCont
);

export default router;