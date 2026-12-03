import express from "express";

const router = express.Router();

import {
    deleteStudentCont,
    registerStudents,
    studentLoginCont,
    studentLogoutCont,
    updateStudentCont
} from "../controller/studentsController.js";

import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";


// ========================================
// REGISTER STUDENT
// ========================================

router.post(
    "/register/students",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    registerStudents
);


// ========================================
// UPDATE STUDENT
// ========================================

router.put(
    "/update/student/:id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    updateStudentCont
);


// ========================================
// DELETE STUDENT
// ========================================

router.delete(
    "/delete/student/:id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    deleteStudentCont
);


// ========================================
// STUDENT LOGIN
// ========================================

router.post(
    "/student/login",
    studentLoginCont
);


// ========================================
// STUDENT LOGOUT
// ========================================

router.post(
    "/student/logout",
    studentLogoutCont
);


export default router;