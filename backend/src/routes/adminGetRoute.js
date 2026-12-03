import express from "express";
import {  getAllAdminsCont,getAdminByIdCont, getAllAdminStatisticsCont,
     getDashboardOverviewCont, getStudentReportCardCont,
      getSubmittedStudentResultSubmissionsCont,
      getStudentResultsForReviewCont,
      downloadStudentReportCardPdfCont,
      getAllAcademicPeriodsCont,
      getClassSubjectsCont,
      getClassResultSummaryCont  } from '../controller/adminController.js'
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js"
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import { getMonthlyStudentStatisticsCont, getRecentRegisteredStudentsCont,
     getStudentAgeStatisticsCont, getStudentGenderStatisticsCont,
      getStudentsByClassStatisticsCont } from "../controller/studentsController.js";
import { getStudentsEligibleForPromotionCont } from "../controller/studentPromotionsController.js";
import { getStudentEndOfSessionSummaryCont } from "../controller/studentEndOfSessionController.js";
import { getStudentGraduationHistoryCont, getStudentsEligibleForGraduationCont } from "../controller/studentGraduationsController.js";

const router = express.Router();

router.get("/profile",adminAuthMildleware, allowedRoleMidleware("admin","super_admin"), (req,res)=>{
     res.status(200).json({
        success: true,
        admin: req.admin
    });
});
router.get(
    "/get/admin/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    getAdminByIdCont
);
router.get("/get/all/admins",adminAuthMildleware, allowedRoleMidleware("super_admin"),getAllAdminsCont)
router.get("/get/admins/statistics",adminAuthMildleware, allowedRoleMidleware("super_admin"),getAllAdminStatisticsCont)
router.get("/admin/statistics/students-by-class",
    adminAuthMildleware, allowedRoleMidleware("super_admin"),getStudentsByClassStatisticsCont)
    router.get("/admin/statistics/students-by-gender",adminAuthMildleware, allowedRoleMidleware("super_admin"),getStudentGenderStatisticsCont)
    router.get("/admin/statistics/monthly-enrolled-students",adminAuthMildleware, allowedRoleMidleware("super_admin"),getMonthlyStudentStatisticsCont)
     router.get(
    "/admin/statistics/students-by-age",adminAuthMildleware, allowedRoleMidleware("super_admin"),getStudentAgeStatisticsCont)
   router.get(
    "/recent/registered/students",adminAuthMildleware, allowedRoleMidleware("super_admin"),getRecentRegisteredStudentsCont)
    router.get(
    "/admin/dashboard/overview",adminAuthMildleware, allowedRoleMidleware("admin","super_admin"),getDashboardOverviewCont)

    router.get(
    "/admin/students/:student_id/report-card/:academic_period_id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentReportCardCont
);

// All result submissions (teacher + admin-uploaded, every non-draft status)
router.get(
    "/admin/student-results/submissions",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getSubmittedStudentResultSubmissionsCont
);

// Subject status, final scores, averages and positions for one class + period
// Query: ?class_id=&academic_period_id=
router.get(
    "/admin/student-results/class-summary",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getClassResultSummaryCont
);

router.get(
    "/admin/student-results/submissions/:submission_id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentResultsForReviewCont
);
router.get(
    "/admin/students/:student_id/report-card/:academic_period_id/pdf",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    downloadStudentReportCardPdfCont
);
router.get(
    "/admin/students/eligible-for-promotion",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentsEligibleForPromotionCont
);

router.get(
    "/admin/students/:student_id/end-of-session",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentEndOfSessionSummaryCont
);
router.get(
    "/admin/students/graduations/eligible",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentsEligibleForGraduationCont
);
router.get(
    "/admin/students/graduations/history/:student_id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getStudentGraduationHistoryCont
);
// Get all academic periods
router.get(
    "/admin/academic-periods",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAllAcademicPeriodsCont
);

// Get subjects assigned to a class
router.get(
    "/admin/class-subjects/:className",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getClassSubjectsCont
);


export default router;