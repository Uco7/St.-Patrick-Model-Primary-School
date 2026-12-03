import api from "../api";

// Get admin dashboard overview
export const getAdminStatistics = async () => {
    const response = await api.get("/admin/dashboard/overview");

    return response.data;
};
// Admin login
export const loginAdmin = async (email, password) => {
    const response = await api.post("/login/admin", {
        email,
        password
    });

    return response.data;
};
// Admin logout
export const logoutAdmin = async () => {
    const response = await api.post("/admin/logout");
    return response.data;
};
// Get currently authenticated admin
export const getAdminProfile = async () => {
    const response = await api.get("/profile");

    return response.data;
};