import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
    getAllTeachers,
    getTeacherById,
    updateTeacher,
    updateTeacherPassword
} from "../../services/admin/teacherService";


// ======================================
// FETCH ALL TEACHERS
// ======================================

export const fetchAllTeachers = createAsyncThunk(
    "teacherManagement/fetchAllTeachers",

    async ({ page = 1, limit = 20 } = {}, { rejectWithValue }) => {
        try {
            const response = await getAllTeachers(page, limit);

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to retrieve teachers."
            );
        }
    }
);


// ======================================
// FETCH TEACHER BY ID
// ======================================

export const fetchTeacherById = createAsyncThunk(
    "teacherManagement/fetchTeacherById",

    async (teacherId, { rejectWithValue }) => {
        try {
            const response = await getTeacherById(teacherId);

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to retrieve teacher details."
            );
        }
    }
);


// ======================================
// UPDATE TEACHER
// ======================================

export const updateTeacherById = createAsyncThunk(
    "teacherManagement/updateTeacherById",

    async ({ teacherId, teacherData }, { rejectWithValue }) => {
        try {
            // Convert frontend field names to backend field names
            const updatedData = {
                full_name: teacherData.full_name.trim(),
                email: teacherData.email.trim().toLowerCase(),
                gender: teacherData.gender,
                class_name: teacherData.class_name || teacherData.classes,
                subjects: teacherData.subjects,
                status: teacherData.status.toLowerCase()
            };

            const response = await updateTeacher(
                teacherId,
                updatedData
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to update teacher information."
            );
        }
    }
);


// ======================================
// CHANGE TEACHER PASSWORD
// ======================================

export const updateTeacherPasswordById = createAsyncThunk(
    "teacherManagement/updateTeacherPasswordById",

    async ({ teacherId, password }, { rejectWithValue }) => {
        try {
            const response = await updateTeacherPassword(
                teacherId,
                password
            );

            return response.data;

        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                "Unable to change the teacher's password."
            );
        }
    }
);


// ======================================
// INITIAL STATE
// ======================================

const initialState = {
    teachers: [],

    // Pagination
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,

    // Individual teacher
    selectedTeacher: null,

    // Loading states
    loading: false,
    detailsLoading: false,
    updating: false,
    passwordLoading: false,

    // Error states
    error: null,
    detailsError: null,
    updateError: null,
    passwordError: null
};


// ======================================
// TEACHER MANAGEMENT SLICE
// ======================================

const teacherManagementSlice = createSlice({
    name: "teacherManagement",

    initialState,

    reducers: {
        clearSelectedTeacher: (state) => {
            state.selectedTeacher = null;
            state.detailsError = null;
            state.passwordError = null;
        },

        clearTeacherPasswordError: (state) => {
            state.passwordError = null;
        }
    },

    extraReducers: (builder) => {
        builder

            // ======================================
            // FETCH ALL TEACHERS
            // ======================================

            .addCase(fetchAllTeachers.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchAllTeachers.fulfilled, (state, action) => {
                state.loading = false;

                state.teachers = action.payload.teachers;
                state.page = action.payload.page;
                state.limit = action.payload.limit;
                state.total = action.payload.total;
                state.totalPages = action.payload.totalPages;
            })

            .addCase(fetchAllTeachers.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            })


            // ======================================
            // FETCH TEACHER BY ID
            // ======================================

            .addCase(fetchTeacherById.pending, (state) => {
                state.detailsLoading = true;
                state.detailsError = null;
                state.selectedTeacher = null;
            })

            .addCase(fetchTeacherById.fulfilled, (state, action) => {
                state.detailsLoading = false;
                state.selectedTeacher = action.payload;
            })

            .addCase(fetchTeacherById.rejected, (state, action) => {
                state.detailsLoading = false;
                state.detailsError = action.payload;
            })


            // ======================================
            // UPDATE TEACHER
            // ======================================

            .addCase(updateTeacherById.pending, (state) => {
                state.updating = true;
                state.updateError = null;
            })

            .addCase(updateTeacherById.fulfilled, (state, action) => {
                state.updating = false;

                const updatedTeacher = action.payload;

                // Update the selected teacher
                state.selectedTeacher = updatedTeacher;

                // Update teacher in the existing list
                state.teachers = state.teachers.map((teacher) =>
                    teacher.id === updatedTeacher.id
                        ? updatedTeacher
                        : teacher
                );
            })

            .addCase(updateTeacherById.rejected, (state, action) => {
                state.updating = false;
                state.updateError = action.payload;
            })


            // ======================================
            // CHANGE TEACHER PASSWORD
            // ======================================

            .addCase(updateTeacherPasswordById.pending, (state) => {
                state.passwordLoading = true;
                state.passwordError = null;
            })

            .addCase(updateTeacherPasswordById.fulfilled, (state) => {
                state.passwordLoading = false;
            })

            .addCase(updateTeacherPasswordById.rejected, (state, action) => {
                state.passwordLoading = false;
                state.passwordError = action.payload;
            });
    }
});

export const {
    clearSelectedTeacher,
    clearTeacherPasswordError
} = teacherManagementSlice.actions;

export default teacherManagementSlice.reducer;