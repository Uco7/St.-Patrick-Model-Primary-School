
import createError from "http-errors";

import {
    getStudentForPromotionModel,
    promoteStudentModel,
    getStudentsEligibleForPromotionModel,
    promoteEntireClassModel
} from "../models/studentPromotionsModel.js";


// ============================================
// CLASS PROMOTION MAP
// ============================================

const classPromotionMap = {
    "Primary 1": "Primary 2",
    "Primary 2": "Primary 3",
    "Primary 3": "Primary 4",
    "Primary 4": "Primary 5",
    "Primary 5": "Primary 6"
};


// ============================================
// 1. PROMOTE INDIVIDUAL STUDENT
// ============================================

export const promoteStudent_handuller = async (
    student_id,
    academic_year,
    approved_by
) => {

    if (!student_id || !academic_year || !approved_by) {
        throw createError(
            400,
            "Student ID, academic year and approving admin are required"
        );
    }

    const student = await getStudentForPromotionModel(student_id);

    if (!student) {
        throw createError(404, "Student not found");
    }

    const promoted_class = classPromotionMap[student.class_name];

    if (!promoted_class) {
        throw createError(
            400,
            "This student's class cannot be promoted using the current class structure"
        );
    }

    try {

        const result = await promoteStudentModel({
            student_id,
            previous_class: student.class_name,
            promoted_class,
            academic_year,
            approved_by
        });

        if (!result) {
            throw createError(404, "Student not found");
        }

        return result;

    } catch (error) {

        if (error.code === "23505") {
            throw createError(
                409,
                "This student has already been promoted in this academic year"
            );
        }

        if (error.code === "STUDENT_CLASS_CHANGED") {
            throw createError(409, error.message);
        }

        throw error;
    }
};


// ============================================
// 2. GET STUDENTS ELIGIBLE FOR PROMOTION
// ============================================

export const getStudentsEligibleForPromotion_handuller = async (
    class_name,
    academic_year
) => {

    if (!class_name || !academic_year) {
        throw createError(
            400,
            "Class name and academic year are required"
        );
    }

    const promoted_class = classPromotionMap[class_name];

    if (!promoted_class) {
        throw createError(
            400,
            "This class cannot be promoted using the current class structure"
        );
    }

    const students = await getStudentsEligibleForPromotionModel(
        class_name,
        academic_year
    );

    return {
        current_class: class_name,
        promoted_class,
        academic_year,
        total_students: students.length,
        students
    };
};


export const promoteEntireClass_handuller = async (
    class_name,
    academic_year,
    approved_by
) => {

    if (!class_name || !academic_year || !approved_by) {
        throw createError(
            400,
            "Class name, academic year and approving admin are required"
        );
    }

    const promoted_class = classPromotionMap[class_name];

    if (!promoted_class) {
        throw createError(
            400,
            "This class cannot be promoted using the current class structure"
        );
    }

    const promotedStudents = await promoteEntireClassModel({
        class_name,
        promoted_class,
        academic_year,
        approved_by
    });

    if (promotedStudents.length === 0) {
        throw createError(
            404,
            "No eligible students found in this class for promotion"
        );
    }

    return {
        current_class: class_name,
        promoted_class,
        academic_year,
        total_promoted: promotedStudents.length,
        students: promotedStudents
    };
};

