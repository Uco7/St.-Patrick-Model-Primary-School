
import api from "../api";

// ========================================
// GET ALL SCHOOL CLASSES
// ========================================

export const getAllClasses = async () => {
    const response = await api.get("/classes");

    return response.data.data;
};

// ========================================
// GET CLASS BY ID
// ========================================

export const getClassById = async (id) => {
    const response = await api.get(`/classes/${id}`);

    return response.data.data;
};
