import api from "../api";

// ======================================
// REGISTER TEACHER
// ======================================

export const registerTeacher = async (teacherData) => {
    const response = await api.post(
        "/register/teacher",
        teacherData
    );

    return response.data;
};


// ======================================
// GET ALL TEACHERS
// ======================================

export const getAllTeachers = async (page = 1, limit = 20) => {
    const response = await api.get(
        `/all/teachers?page=${page}&limit=${limit}`
    );

    return response.data;
};


// ======================================
// GET TEACHER BY ID
// ======================================

export const getTeacherById = async (teacherId) => {
    const response = await api.get(
        `/teacher/${teacherId}`
    );

    return response.data;
};


// ======================================
// UPDATE TEACHER
// ======================================

export const updateTeacher = async (teacherId, teacherData) => {
    const response = await api.patch(
        `/update/teacher/${teacherId}`,
        teacherData
    );

    return response.data;
};


// ======================================
// CHANGE TEACHER PASSWORD (admin action)
// PATCH /teacher/update/:id/password
// Body: { password }  (minimum 8 characters)
// ======================================

export const updateTeacherPassword = async (teacherId, password) => {
    const response = await api.patch(
        `/teacher/update/${teacherId}/password`,
        { password }
    );

    return response.data;
};


// Get student gender statistics
export const getStudentGenderStatistics = async () => {
    const response = await api.get("/students/statistics/gender");
    return response.data;
};

// Get students by class statistics
export const getStudentsByClassStatistics = async () => {
    const response = await api.get("/students/statistics/class");
    return response.data;
};

// Get monthly student enrollment statistics
export const getMonthlyStudentStatistics = async () => {
    const response = await api.get("/students/statistics/monthly");
    return response.data;
};

// Get student age statistics
export const getStudentAgeStatistics = async () => {
    const response = await api.get("/students/statistics/age");
    return response.data;
};