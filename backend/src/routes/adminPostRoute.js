import express from "express";

import {
    adminLoginCont,
    createAdminCont,
    updateAdminByIdCont,
    deleteAdminByIdCont,
    updateAdminPasswordCont,
    deactivateAdminAccountBYIdCont,
    reactivateAdminByIdCont,
    approveStudentResultSubmissionCont,
    rejectStudentResultSubmissionCont,
    publishStudentResultSubmissionCont,
    publishAdminStudentResultSubmissionCont,
    publishClassResultsCont,
    publishStudentReportCardCont,
    rejectStudentReportCardCont,
    adminLogoutCont,
    resetAdminPasswordCont,
    uploadAdminStudentResultsCont
} from "../controller/adminController.js";

import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";

import {
    promoteEntireClassCont,
    promoteStudentCont
} from "../controller/studentPromotionsController.js";

import { graduateStudentCont } from "../controller/studentGraduationsController.js";

const router = express.Router();

router.post("/login/admin", adminLoginCont);
router.post("/admin/logout", adminLogoutCont);

router.post(
    "/register/admin",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    createAdminCont
);

router.patch(
    "/update/admin/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    updateAdminByIdCont
);

router.delete(
    "/delete/admin/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    deleteAdminByIdCont
);

router.patch(
    "/update-password",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    updateAdminPasswordCont
);

router.patch(
    "/deactivate/admin/account/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    deactivateAdminAccountBYIdCont
);

router.patch(
    "/activate/admin/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    reactivateAdminByIdCont
);

// Submission review workflow (teacher submissions and admin uploads)
// Body (optional): { admin_comment }
router.patch(
    "/admin/student-results/submissions/:submission_id/approve",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    approveStudentResultSubmissionCont
);

// Body (required): { admin_comment }
router.patch(
    "/admin/student-results/submissions/:submission_id/reject",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    rejectStudentResultSubmissionCont
);

// Body (optional): { admin_comment }
router.patch(
    "/admin/student-results/submissions/:submission_id/publish",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    publishStudentResultSubmissionCont
);

// Publish every approved subject for one class + period
// Body: { class_id, academic_period_id, admin_comment? }
router.patch(
    "/admin/student-results/class-publish",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    publishClassResultsCont
);

router.patch(
    "/admin/student-results/student-publish",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    publishStudentReportCardCont
);

router.patch(
    "/admin/student-results/student-reject",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    rejectStudentReportCardCont
);

// Admin-uploaded results workflow
router.post(
    "/admin/student-results/upload",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    uploadAdminStudentResultsCont
);

router.patch(
    "/admin/student-results/admin-submissions/:submission_id/publish",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    publishAdminStudentResultSubmissionCont
);

// Student promotions
router.post(
    "/admin/students/promote",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    promoteStudentCont
);

router.post(
    "/admin/students/promote-entire-class",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    promoteEntireClassCont
);

// Student graduation
router.post(
    "/admin/students/graduations/graduate",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    graduateStudentCont
);

// Admin password reset
router.patch(
    "/reset-password/:id",
    adminAuthMildleware,
    allowedRoleMidleware("super_admin"),
    resetAdminPasswordCont
);

export default router;
