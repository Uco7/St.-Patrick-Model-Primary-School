import express from "express";
import { getPublicSchoolStatsCont } from "../controller/publicStatsController.js";


const router = express.Router();

// Public: used by the landing page. No login required.
router.get("/public/school-stats", getPublicSchoolStatsCont);

export default router;