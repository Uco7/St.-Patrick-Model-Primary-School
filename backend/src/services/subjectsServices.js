import {
    getAllSubjects
} from "../models/subjectsModel.js";

// ========================================
// GET ALL SUBJECTS
// ========================================

export const getAllSubjects_handuller = async () => {
    const subjects = await getAllSubjects();

    return subjects;
};