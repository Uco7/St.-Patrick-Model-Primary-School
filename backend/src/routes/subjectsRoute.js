import express from "express";

const router = express.Router();

import {
    getAllSubjectsCont
} from "../controller/subjectsController.js";

import adminAuthMildleware from "../mildleware/adminAuthMildleware.js";
import allowedRoleMidleware from "../mildleware/roleMiddleware.js";

// ========================================
// GET ALL SUBJECTS
// GET /api/v1/subjects
// ========================================

router.get(
    "/subjects",
    adminAuthMildleware,
    allowedRoleMidleware("admin", "super_admin"),
    getAllSubjectsCont
);

export default router;