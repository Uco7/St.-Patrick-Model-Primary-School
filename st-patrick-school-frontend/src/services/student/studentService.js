import api from "../api";

// Every function returns the unwrapped `data` from the API response.

export const studentLogin = async (admission_number) => {
    const response = await api.post("/student/login", { admission_number });
    return response.data.data;
};

export const studentLogout = async () => {
    await api.post("/student/logout");
};

export const getStudentProfile = async () => {
    const response = await api.get("/student/profile");
    return response.data.data;
};

export const getStudentAcademicPeriods = async () => {
    const response = await api.get("/student/academic-periods");
    return response.data.data;
};

export const getMyReportCard = async (academic_period_id) => {
    const response = await api.get("/student/report-card", {
        params: { academic_period_id }
    });

    return response.data.data;
};

export const getMyAttendance = async ({ start_date, end_date }) => {
    const response = await api.get("/student/attendance", {
        params: { start_date, end_date }
    });

    return response.data.data;
};