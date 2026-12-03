import express from "express";
import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";
import {
    deleteStudentResultCont,
    deleteTeacherCont,
    registerTeacherCont,
    resubmitReportCardCont,
    saveStudentReportCommentCont,
    submitStudentResultSubmissionCont,
    teacherLoginCont,
    teacherLogoutCont,
    updateStudentResultCont,
    updateTeacherCont,
    updateTeacherPasswordCont,
    uploadStudentResultCont
} from "../controller/teachersController.js";
import teacherAuthMildleware from "../mildleware/teacherAuthMildleware.js";




const router = express.Router();

router.post("/register/teacher",adminAuthMildleware,allowedRoleMidleware("admin", "super_admin"),registerTeacherCont);
router.post(
    "/teacher/login",teacherLoginCont)
router.patch("/update/teacher/:id",adminAuthMildleware,allowedRoleMidleware("admin", "super_admin"),updateTeacherCont)
router.delete(
    "/delete/teacher/:id",adminAuthMildleware,allowedRoleMidleware("admin", "super_admin"),deleteTeacherCont)
router.patch(
    "/teacher/update/:id/password",adminAuthMildleware,allowedRoleMidleware("admin", "super_admin"),updateTeacherPasswordCont);
router.post(
    "/teacher/upload/student-result",
    teacherAuthMildleware,
    uploadStudentResultCont
);
router.post(
    "/teacher/students/report-comment",
    teacherAuthMildleware,
    saveStudentReportCommentCont
);
router.put(
    "/teacher/students/results/:result_id",
    teacherAuthMildleware,
    updateStudentResultCont
);
router.delete(
    "/teacher/del/students/results/:result_id",
    teacherAuthMildleware,
    deleteStudentResultCont
);
router.post(
    "/teacher/students/results/submit",
    teacherAuthMildleware,
    submitStudentResultSubmissionCont
);

// Teacher sends a rejected report card back to the admin after correcting scores.
router.post(
    "/teacher/students/report-card/resubmit",
    teacherAuthMildleware,
    resubmitReportCardCont
);

router.post("/teacher/logout", teacherAuthMildleware, teacherLogoutCont);

export default router;