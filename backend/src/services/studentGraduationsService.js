
import createError from "http-errors";

import {
    getStudentGraduationHistoryModel,
    getStudentsEligibleForGraduationModel,
    graduateStudentModel
} from "../models/studentGraduationsModel.js";


// ============================================
// 1. GET STUDENTS ELIGIBLE FOR GRADUATION
// ============================================

export const getStudentsEligibleForGraduation_handuller = async (
    academic_year
) => {

    if (!academic_year || typeof academic_year !== "string") {
        throw createError(400, "Academic year is required");
    }

    const students = await getStudentsEligibleForGraduationModel(
        academic_year.trim()
    );

    return students;
};


// ============================================
// 2. GRADUATE STUDENT
// ============================================

export const graduateStudent_handuller = async ({
    student_id,
    academic_year,
    graduation_date,
    approved_by
}) => {

    if (!student_id || !Number.isInteger(Number(student_id))) {
        throw createError(400, "Valid student ID is required");
    }

    if (!academic_year || typeof academic_year !== "string") {
        throw createError(400, "Academic year is required");
    }

    if (
        !graduation_date ||
        !/^\d{4}-\d{2}-\d{2}$/.test(graduation_date) ||
        Number.isNaN(Date.parse(`${graduation_date}T00:00:00Z`)) ||
        new Date(`${graduation_date}T00:00:00Z`).toISOString().slice(0, 10) !== graduation_date
    ) {
        throw createError(400, "A valid graduation date is required in YYYY-MM-DD format");
    }

    if (!approved_by) {
        throw createError(401, "Administrator authentication is required");
    }

    try {

        const result = await graduateStudentModel({
            student_id: Number(student_id),
            academic_year: academic_year.trim(),
            graduation_date,
            approved_by
        });

        if (!result) {
            throw createError(404, "Student not found");
        }

        return result;

    } catch (error) {

        if (error.code === "STUDENT_NOT_ELIGIBLE") {
            throw createError(400, error.message);
        }

        if (error.code === "STUDENT_ALREADY_GRADUATED") {
            throw createError(409, error.message);
        }

        throw error;
    }
};

 
// ============================================
// 3. GET STUDENT GRADUATION HISTORY
// ============================================

export const getStudentGraduationHistory_handuller = async (
    student_id
) => {

    if (!student_id || !Number.isInteger(Number(student_id))) {
        throw createError(400, "Valid student ID is required");
    }

    const history = await getStudentGraduationHistoryModel(
        Number(student_id)
    );

    return history;
};

