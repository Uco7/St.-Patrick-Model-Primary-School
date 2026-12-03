
import {
    promoteStudent_handuller,
    getStudentsEligibleForPromotion_handuller,
    promoteEntireClass_handuller
} from "../services/studentPromotionsService.js";


// ============================================
// 1. PROMOTE INDIVIDUAL STUDENT
// ============================================

export const promoteStudentCont = async (req, res, next) => {
    try {
        const { student_id, academic_year } = req.body;

        const approved_by = req.admin.id;

        const result = await promoteStudent_handuller(
            student_id,
            academic_year,
            approved_by
        );

        res.status(200).json({
            status: true,
            message: "Student promoted successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};


// ============================================
// 2. GET STUDENTS ELIGIBLE FOR PROMOTION
// ============================================

export const getStudentsEligibleForPromotionCont = async (
    req,
    res,
    next
) => {
    try {
        const { class_name, academic_year } = req.query;

        const result = await getStudentsEligibleForPromotion_handuller(
            class_name,
            academic_year
        );

        res.status(200).json({
            status: true,
            message: "Eligible students retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const promoteEntireClassCont = async (req, res, next) => {
    try {
        const {
            class_name,
            academic_year
        } = req.body;

        const approved_by = req.admin.id;

        const result = await promoteEntireClass_handuller(
            class_name,
            academic_year,
            approved_by
        );

        res.status(200).json({
            status: true,
            message: "Entire class promoted successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

