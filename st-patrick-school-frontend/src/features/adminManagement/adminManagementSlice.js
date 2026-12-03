
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
    getAllAdmins,
    getAllAdminStatistics,
    getAdminById,
    updateAdmin as updateAdminService,
    deactivateAdmin as deactivateAdminService,
    reactivateAdmin as reactivateAdminService,
    deleteAdmin as deleteAdminService,
    updateOwnAdminPassword as updateOwnAdminPasswordService,
    resetAdminPassword as resetAdminPasswordService
} from "../../services/admin/adminManagementService";
// ============================================
// REFRESH ADMIN DATA AFTER CHANGES
// ============================================

const refreshAdminData = async (dispatch) => {
    await Promise.all([
        dispatch(fetchAllAdmins()),
        dispatch(fetchAdminStatistics())
    ]);
};

// ============================================
// FETCH ALL ADMINISTRATORS
// ============================================

export const fetchAllAdmins = createAsyncThunk(
    "adminManagement/fetchAllAdmins",
    async (_, { rejectWithValue }) => {
        try {
            return await getAllAdmins();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch administrators"
            );
        }
    }
);

// ============================================
// FETCH ADMIN STATISTICS
// ============================================

export const fetchAdminStatistics = createAsyncThunk(
    "adminManagement/fetchAdminStatistics",
    async (_, { rejectWithValue }) => {
        try {
            return await getAllAdminStatistics();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to fetch administrator statistics"
            );
        }
    }
);

// ============================================
// FETCH ONE ADMINISTRATOR
// ============================================

export const fetchAdminDetails = createAsyncThunk(
    "adminManagement/fetchAdminDetails",
    async (id, { rejectWithValue }) => {
        try {
            return await getAdminById(id);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to retrieve administrator details"
            );
        }
    }
);

// ============================================
// UPDATE ADMINISTRATOR
// ============================================

export const updateAdminById = createAsyncThunk(
    "adminManagement/updateAdminById",
    async ({ id, adminData }, { dispatch, rejectWithValue }) => {
        try {
            const response = await updateAdminService(id, adminData);

            await refreshAdminData(dispatch);

            return response;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to update administrator"
            );
        }
    }
);

// ============================================
// DEACTIVATE ADMINISTRATOR
// ============================================

export const deactivateAdminAccount = createAsyncThunk(
    "adminManagement/deactivateAdminAccount",
    async (id, { dispatch, rejectWithValue }) => {
        try {
            const response = await deactivateAdminService(id);

            await refreshAdminData(dispatch);

            return response;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to deactivate administrator"
            );
        }
    }
);

// ============================================
// REACTIVATE ADMINISTRATOR
// ============================================

export const reactivateAdminAccount = createAsyncThunk(
    "adminManagement/reactivateAdminAccount",
    async (id, { dispatch, rejectWithValue }) => {
        try {
            const response = await reactivateAdminService(id);

            await refreshAdminData(dispatch);

            return response;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to activate administrator"
            );
        }
    }
);

// ============================================
// DELETE ADMINISTRATOR
// ============================================

export const deleteAdminAccount = createAsyncThunk(
    "adminManagement/deleteAdminAccount",
    async (id, { dispatch, rejectWithValue }) => {
        try {
            const response = await deleteAdminService(id);

            await refreshAdminData(dispatch);

            return response;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to delete administrator"
            );
        }
    }
);

// Change the currently logged-in administrator's password
export const changeOwnAdminPassword = createAsyncThunk(
    "adminManagement/changeOwnAdminPassword",
    async (passwordData, { rejectWithValue }) => {
        try {
            return await updateOwnAdminPasswordService(passwordData);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to change password"
            );
        }
    }
);
// Reset an administrator's password
export const resetAdminPasswordById = createAsyncThunk(
    "adminManagement/resetAdminPasswordById",
    async ({ id, newPassword }, { rejectWithValue }) => {
        try {
            return await resetAdminPasswordService(id, newPassword);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Failed to reset administrator password"
            );
        }
    }
);
// ============================================
// INITIAL STATE
// ============================================

const initialState = {
    admins: [],
    statistics: null,
    pagination: null,
    selectedAdmin: null,
    loading: false,
    statisticsLoading: false,
    actionLoading: false,
    detailsLoading: false,
    passwordLoading: false,
    error: null,
    statisticsError: null,
    actionError: null,
    detailsError: null,
    passwordError: null
};

// ============================================
// ADMIN MANAGEMENT SLICE
// ============================================

const adminManagementSlice = createSlice({
    name: "adminManagement",

    initialState,

    reducers: {
        clearAdminManagementError: (state) => {
    state.error = null;
    state.statisticsError = null;
    state.actionError = null;
    state.detailsError = null;
    state.passwordError = null;
},

        clearSelectedAdmin: (state) => {
            state.selectedAdmin = null;
            state.detailsError = null;
        }
    },

    extraReducers: (builder) => {

        // ========================================
        // FETCH ALL ADMINS
        // ========================================

        builder
            .addCase(fetchAllAdmins.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchAllAdmins.fulfilled, (state, action) => {
                state.loading = false;
                state.admins = action.payload.data || [];
                state.pagination = action.payload.pagination || null;
            })

            .addCase(fetchAllAdmins.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });

        // ========================================
        // FETCH ADMIN STATISTICS
        // ========================================

        builder
            .addCase(fetchAdminStatistics.pending, (state) => {
                state.statisticsLoading = true;
                state.statisticsError = null;
            })

            .addCase(fetchAdminStatistics.fulfilled, (state, action) => {
                state.statisticsLoading = false;
                state.statistics = action.payload.data;
            })

            .addCase(fetchAdminStatistics.rejected, (state, action) => {
                state.statisticsLoading = false;
                state.statisticsError = action.payload;
            });

        // ========================================
        // FETCH ONE ADMIN
        // ========================================

        builder
            .addCase(fetchAdminDetails.pending, (state) => {
                state.detailsLoading = true;
                state.detailsError = null;
            })

            .addCase(fetchAdminDetails.fulfilled, (state, action) => {
                state.detailsLoading = false;
                state.selectedAdmin = action.payload.data ?? action.payload;
            })

            .addCase(fetchAdminDetails.rejected, (state, action) => {
                state.detailsLoading = false;
                state.detailsError = action.payload;
            });

        // ========================================
        // UPDATE, ACTIVATE, DEACTIVATE AND DELETE
        // ========================================

        const managementActions = [
            updateAdminById,
            deactivateAdminAccount,
            reactivateAdminAccount,
            deleteAdminAccount
        ];

        managementActions.forEach((action) => {

            builder
                .addCase(action.pending, (state) => {
                    state.actionLoading = true;
                    state.actionError = null;
                })

                .addCase(action.fulfilled, (state) => {
                    state.actionLoading = false;
                })

                .addCase(action.rejected, (state, action) => {
                    state.actionLoading = false;
                    state.actionError = action.payload;
                });

        });
        // Change own password
builder
    .addCase(changeOwnAdminPassword.pending, (state) => {
        state.passwordLoading = true;
        state.passwordError = null;
    })
    .addCase(changeOwnAdminPassword.fulfilled, (state) => {
        state.passwordLoading = false;
        state.passwordError = null;
    })
    .addCase(changeOwnAdminPassword.rejected, (state, action) => {
        state.passwordLoading = false;
        state.passwordError = action.payload;
    });

// Reset an administrator's password
builder
    .addCase(resetAdminPasswordById.pending, (state) => {
        state.passwordLoading = true;
        state.passwordError = null;
    })
    .addCase(resetAdminPasswordById.fulfilled, (state) => {
        state.passwordLoading = false;
        state.passwordError = null;
    })
    .addCase(resetAdminPasswordById.rejected, (state, action) => {
        state.passwordLoading = false;
        state.passwordError = action.payload;
    });
    }
});

// ============================================
// EXPORT ACTIONS
// ============================================

export const {
    clearAdminManagementError,
    clearSelectedAdmin
} = adminManagementSlice.actions;

export default adminManagementSlice.reducer;
