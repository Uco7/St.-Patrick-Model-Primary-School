import express from "express";

import {
    exportAdminClassAttendanceCSVCont,
    getAdminClassAttendanceReportCont,
    getAttendanceByClassCont,
    getAttendanceStatisticsByClassCont,
    getAttendanceSummaryByClassCont,
    getClassAttendanceReportCont,
    getClassAttendanceSummaryByDateRangeCont,
    getDailyClassAttendanceSummaryCont,
    getSchoolAttendanceSummaryByDateRangeCont,
    getSchoolDailyAttendanceSummaryCont,
    getStudentAttendanceHistoryCont,
    getStudentAttendanceStatisticsCont,
    getTeacherClassAttendanceCont,
    getUnmarkedStudentsByClassCont
} from "../controller/attendanceController.js";

import teacherAuthMildleware from "../mildleware/teacherAuthMildleware.js";
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";

const router = express.Router();

// Teacher attendance page: one assigned class on one date.
// (Two path segments, so it never collides with GET /teacher/:id.)
router.get(
    "/teacher/attendance/class",
    teacherAuthMildleware,
    getTeacherClassAttendanceCont
);

router.get(
    "/teacher/get/class-attendance",
    teacherAuthMildleware,
    getAttendanceByClassCont
);
router.get(
    "/teacher-class/statistics",
    teacherAuthMildleware,
    getAttendanceStatisticsByClassCont
);
router.get(
    "/my-class/summary",
    teacherAuthMildleware,
    getAttendanceSummaryByClassCont
);

router.get(
    "/my-class/unmarked",
    teacherAuthMildleware,
    getUnmarkedStudentsByClassCont
);

router.get(
    "/students/:student_id/history",
    teacherAuthMildleware,
    getStudentAttendanceHistoryCont
);

router.get(
    "/students/:student_id/statistics",
    teacherAuthMildleware,
    getStudentAttendanceStatisticsCont
);

router.get(
    "/my-class/report",
    teacherAuthMildleware,
    getClassAttendanceReportCont
);

router.get(
    "/my-class/attendance/report/date/range/summary",
    teacherAuthMildleware,
    getClassAttendanceSummaryByDateRangeCont
);
router.get(
    "/my-class/attendance/daily-summary",
    teacherAuthMildleware,
    getDailyClassAttendanceSummaryCont
);

router.get(
    "/admin/view/school/summary",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getSchoolAttendanceSummaryByDateRangeCont
);
router.get(
    "/admin/class/attendance/report",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAdminClassAttendanceReportCont
);
router.get(
    "/admin/class/attendance/report/csv",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    exportAdminClassAttendanceCSVCont
);
router.get(
    "/admin/daily/school/summary",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getSchoolDailyAttendanceSummaryCont
);

export default router;