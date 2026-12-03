import {
    getAllSubjects_handuller
} from "../services/subjectsServices.js";

// ========================================
// GET ALL SUBJECTS
// ========================================

export const getAllSubjectsCont = async (req, res, next) => {
    try {
        const subjects = await getAllSubjects_handuller();

        return res.status(200).json({
            status: true,
            message: "Subjects retrieved successfully",
            data: subjects
        });

    } catch (error) {
        next(error);
    }
};