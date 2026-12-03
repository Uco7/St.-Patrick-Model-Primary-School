import api from "../api";

// Get all administrator accounts
export const getAllAdmins = async () => {
    const response = await api.get("/get/all/admins");
    return response.data;
};

// Get administrator statistics
export const getAllAdminStatistics = async () => {
    const response = await api.get("/get/admins/statistics");
    return response.data;
};

// Get one administrator by ID
export const getAdminById = async (id) => {
    const response = await api.get(`/get/admin/${id}`);
    return response.data;
};

// Register a new administrator
export const registerAdmin = async (adminData) => {
    const response = await api.post("/register/admin", adminData);
    return response.data;
};

// Update administrator details
export const updateAdmin = async (id, adminData) => {
    const response = await api.patch(`/update/admin/${id}`, adminData);
    return response.data;
};

// Deactivate administrator account
export const deactivateAdmin = async (id) => {
    const response = await api.patch(`/deactivate/admin/account/${id}`);
    return response.data;
};

// Reactivate administrator account
export const reactivateAdmin = async (id) => {
    const response = await api.patch(`/activate/admin/${id}`);
    return response.data;
};

// Delete administrator account
export const deleteAdmin = async (id) => {
    const response = await api.delete(`/delete/admin/${id}`);
    return response.data;
};



 // Change the currently logged-in administrator's password
export const updateOwnAdminPassword = async (passwordData) => {
    const response = await api.patch(
        "/update-password",
        passwordData
    );

    return response.data;
};

// Reset another administrator's password (or the super-admin's own password)
export const resetAdminPassword = async (id, newPassword) => {
    const response = await api.patch(
        `/reset-password/${id}`,
        { newPassword }
    );

    return response.data;
};
