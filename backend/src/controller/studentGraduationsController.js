
import {
    getStudentGraduationHistory_handuller,
    getStudentsEligibleForGraduation_handuller,
    graduateStudent_handuller
} from "../services/studentGraduationsService.js";


// ============================================
// 1. GET STUDENTS ELIGIBLE FOR GRADUATION
// ============================================

export const getStudentsEligibleForGraduationCont = async (
    req,
    res,
    next
) => {

    try {

        const { academic_year } = req.query;

        const students = await getStudentsEligibleForGraduation_handuller(
            academic_year
        );

        return res.status(200).json({
            status: true,
            message: "Eligible students retrieved successfully",
            total_students: students.length,
            data: students
        });

    } catch (error) {
        next(error);
    }
};


// ============================================
// 2. GRADUATE STUDENT
// ============================================

export const graduateStudentCont = async (req, res, next) => {

    try {

        const { student_id, academic_year, graduation_date } = req.body;

        const result = await graduateStudent_handuller({
            student_id,
            academic_year,
            graduation_date,
            approved_by: req.admin.id
        });

        return res.status(200).json({
            status: true,
            message: "Student graduated successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

 
// ============================================
// 3. GET STUDENT GRADUATION HISTORY
// ============================================

export const getStudentGraduationHistoryCont = async (
    req,
    res,
    next
) => {

    try {

        const { student_id } = req.params;

        const history = await getStudentGraduationHistory_handuller(
            student_id
        );

        return res.status(200).json({
            status: true,
            message: "Student graduation history retrieved successfully",
            total_records: history.length,
            data: history
        });

    } catch (error) {
        next(error);
    }
};

