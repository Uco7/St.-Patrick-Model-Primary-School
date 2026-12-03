
import express from "express";

const router = express.Router();

import {
    getAllClassesCont,
    getClassByIdCont
} from "../controller/classesController.js";

import {
    getResultEntryStudentsCont,
    getResultEntrySubjectsCont
} from "../controller/resultEntryController.js";

import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";


// ========================================
// GET ALL CLASSES
// GET /api/v1/classes
// ========================================

router.get(
    "/classes",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAllClassesCont
);


// ========================================
// GET CLASS BY ID
// GET /api/v1/classes/:id
// ========================================

router.get(
    "/classes/:id",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getClassByIdCont
);


// ========================================
// GET STUDENTS IN A CLASS
// GET /api/v1/classes/:classId/students
// ========================================

router.get(
    "/classes/:classId/students",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getResultEntryStudentsCont
);


// ========================================
// GET SUBJECTS ASSIGNED TO A CLASS
// GET /api/v1/classes/:classId/subjects
// ========================================

router.get(
    "/classes/:classId/subjects",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getResultEntrySubjectsCont
);


export default router;
