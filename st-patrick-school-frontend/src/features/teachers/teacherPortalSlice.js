import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import * as teacherService from "../../services/teacher/teacherService";


const getError = (error, fallback) => ({
    status: error.response?.status ?? null,
    message: teacherService.getApiMessage(error, fallback)
});


// ========================================
// THUNKS
// ========================================

export const teacherLoginThunk = createAsyncThunk(
    "teacherPortal/login",
    async ({ email, password }, { rejectWithValue }) => {
        try {
            return await teacherService.teacherLogin(email, password);
        } catch (error) {
            return rejectWithValue(getError(error, "Login failed."));
        }
    }
);

export const teacherLogoutThunk = createAsyncThunk(
    "teacherPortal/logout",
    async () => {
        try {
            await teacherService.teacherLogout();
        } catch {
            // The session is cleared on the client either way.
        }
    }
);

export const fetchTeacherProfileThunk = createAsyncThunk(
    "teacherPortal/fetchProfile",
    async (_, { rejectWithValue }) => {
        try {
            return await teacherService.getTeacherProfile();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your profile.")
            );
        }
    }
);

// Skipped while a request is running or the periods are already loaded.
export const fetchTeacherPeriodsThunk = createAsyncThunk(
    "teacherPortal/fetchPeriods",
    async (_, { rejectWithValue }) => {
        try {
            return await teacherService.getTeacherPeriods();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load academic periods.")
            );
        }
    },
    {
        condition: (_, { getState }) => {
            const { periodsStatus } = getState().teacherPortal;

            return periodsStatus !== "loading" && periodsStatus !== "ready";
        }
    }
);

// Loads every student in the teacher's classes once and shares the result
// between pages. It is skipped while a request is running or the list is
// already loaded, and it can be retried after an error.
export const fetchMyStudentsThunk = createAsyncThunk(
    "teacherPortal/fetchStudents",
    async (_, { rejectWithValue }) => {
        try {
            return await teacherService.getAllMyStudents();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your students.")
            );
        }
    },
    {
        condition: (_, { getState }) => {
            const { studentsStatus } = getState().teacherPortal;

            return studentsStatus !== "loading" && studentsStatus !== "ready";
        }
    }
);

// The teacher's result submissions (every status), shared by the
// Result Submissions and Rejected Results pages.
// Pass { force: true } to reload after a save, submit or resubmit.
export const fetchMySubmissionsThunk = createAsyncThunk(
    "teacherPortal/fetchSubmissions",
    async (_, { rejectWithValue }) => {
        try {
            return await teacherService.getMySubmissions();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your result submissions.")
            );
        }
    },
    {
        condition: (arg, { getState }) => {
            const { submissionsStatus } = getState().teacherPortal;

            if (submissionsStatus === "loading") return false;
            if (arg?.force) return true;

            return submissionsStatus !== "ready";
        }
    }
);


// ========================================
// SLICE
// ========================================

const initialState = {
    teacher: null,
    authChecked: false,

    periods: [],
    periodsStatus: "idle",
    periodsError: null,

    students: [],
    studentsStatus: "idle",
    studentsError: null,

    submissions: [],
    submissionsStatus: "idle",
    submissionsError: null
};

const teacherPortalSlice = createSlice({
    name: "teacherPortal",
    initialState,

    reducers: {
        teacherSessionExpired: () => ({
            ...initialState,
            authChecked: true
        })
    },

    extraReducers: (builder) => {
        builder

            .addCase(teacherLoginThunk.fulfilled, (state, action) => {
                // A new login always starts from a clean slate.
                return {
                    ...initialState,
                    teacher: action.payload,
                    authChecked: true
                };
            })

            .addCase(teacherLogoutThunk.fulfilled, () => ({
                ...initialState,
                authChecked: true
            }))

            .addCase(fetchTeacherProfileThunk.fulfilled, (state, action) => {
                state.teacher = action.payload;
                state.authChecked = true;
            })
            .addCase(fetchTeacherProfileThunk.rejected, () => ({
                ...initialState,
                authChecked: true
            }))

            .addCase(fetchTeacherPeriodsThunk.pending, (state) => {
                state.periodsStatus = "loading";
                state.periodsError = null;
            })
            .addCase(fetchTeacherPeriodsThunk.fulfilled, (state, action) => {
                state.periods = action.payload;
                state.periodsStatus = "ready";
            })
            .addCase(fetchTeacherPeriodsThunk.rejected, (state, action) => {
                if (action.meta.condition) return;

                state.periodsStatus = "error";
                state.periodsError = action.payload?.message;
            })

            .addCase(fetchMyStudentsThunk.pending, (state) => {
                state.studentsStatus = "loading";
                state.studentsError = null;
            })
            .addCase(fetchMyStudentsThunk.fulfilled, (state, action) => {
                state.students = action.payload;
                state.studentsStatus = "ready";
            })
            .addCase(fetchMyStudentsThunk.rejected, (state, action) => {
                if (action.meta.condition) return;

                state.studentsStatus = "error";
                state.studentsError = action.payload?.message;
            })

            .addCase(fetchMySubmissionsThunk.pending, (state) => {
                state.submissionsStatus = "loading";
                state.submissionsError = null;
            })
            .addCase(fetchMySubmissionsThunk.fulfilled, (state, action) => {
                state.submissions = action.payload;
                state.submissionsStatus = "ready";
            })
            .addCase(fetchMySubmissionsThunk.rejected, (state, action) => {
                if (action.meta.condition) return;

                state.submissionsStatus = "error";
                state.submissionsError = action.payload?.message;
            });
    }
});

export const { teacherSessionExpired } = teacherPortalSlice.actions;

export default teacherPortalSlice.reducer;