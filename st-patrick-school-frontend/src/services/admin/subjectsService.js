
import api from "../api";

// ========================================
// GET ALL SCHOOL SUBJECTS
// ========================================

export const getAllSubjects = async () => {
    const response = await api.get("/subjects");

    return response.data.data;
};
