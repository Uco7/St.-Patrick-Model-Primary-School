import express from "express";

import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import teacherAuthMildleware from "../mildleware/teacherAuthMildleware.js";

import {
    getAllTeachersCont,
    getClassSubjectResultsCont,
    getMyClassStudentsCont,
    getTeacherAcademicPeriodsCont,
    getTeacherApprovedSubmissionsCont,
    getTeacherByIdCont,
    getTeacherClassApprovedResultsCont,
    getTeacherClassResultsOverviewCont,
    getTeacherProfileCont,
    getTeacherRejectedSubmissionsCont,
    getTeacherSubmissionDetailCont,
    getTeacherSubmissionsCont,
    getTeacherSubmittedSubmissionsCont,
    getTeachersByClassCont,
    getTeachersByGenderCont,
    getTeachersByStatusCont,
    getTeachersBySubjectCont,
    getTeachersOverviewCont
} from "../controller/teachersController.js";


const router = express.Router();

router.get("/teacher/profile", teacherAuthMildleware, getTeacherProfileCont);

// Teacher-safe, read-only list of academic periods.
router.get("/teacher/academic/periods", teacherAuthMildleware, getTeacherAcademicPeriodsCont);

// Approved subject results for one of the teacher's classes.
router.get("/teacher/class/approved-results", teacherAuthMildleware, getTeacherClassApprovedResultsCont);

// Student-by-student overview (every subject, scores, average, position)
// for one of the teacher's classes. Includes the teacher's own subjects
// in every status, even before an admin has approved them.
router.get("/teacher/class/results-overview", teacherAuthMildleware, getTeacherClassResultsOverviewCont);

router.get("/all/teachers", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getAllTeachersCont);

router.get("/teacher/:id", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeacherByIdCont);

router.get("/teachers/statistics/status", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeachersByStatusCont);
router.get("/teachers/statistics/gender", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeachersByGenderCont);
router.get("/teachers/statistics/class", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeachersByClassCont);
router.get("/teachers/statistics/subject", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeachersBySubjectCont);
router.get("/teachers/dashboard/overview", adminAuthMildleware, allowedRoleMidleware("admin", "super_admin"), getTeachersOverviewCont);

router.get("/my-class/students", teacherAuthMildleware, getMyClassStudentsCont);

router.get(
    "/teacher/classes/subjects/:class_subject_id/results/:academic_period_id",
    teacherAuthMildleware,
    getClassSubjectResultsCont
);

// Results by status. All of these belong to the logged-in teacher only.
router.get("/teacher/students/results/submitted", teacherAuthMildleware, getTeacherSubmittedSubmissionsCont);
router.get("/teacher/students/results/rejected", teacherAuthMildleware, getTeacherRejectedSubmissionsCont);
router.get("/teacher/students/results/approved", teacherAuthMildleware, getTeacherApprovedSubmissionsCont);

// All of this teacher's result submissions (every status).
router.get("/teacher/students/results/submissions", teacherAuthMildleware, getTeacherSubmissionsCont);

// One submission with every student's scores.
router.get(
    "/teacher/students/results/submissions/:submission_id",
    teacherAuthMildleware,
    getTeacherSubmissionDetailCont
);

export default router;