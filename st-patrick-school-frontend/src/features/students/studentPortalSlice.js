import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import * as studentService from "../../services/student/studentService";


const getError = (error, fallback) => ({
    status: error.response?.status ?? null,
    message:
        error.response?.data?.message ||
        (!error.response && error.request
            ? "Unable to reach the server. Check your connection."
            : fallback)
});


// ========================================
// THUNKS
// ========================================

export const studentLoginThunk = createAsyncThunk(
    "studentPortal/login",
    async (admissionNumber, { rejectWithValue }) => {
        try {
            const data = await studentService.studentLogin(admissionNumber);
            return data.student;
        } catch (error) {
            return rejectWithValue(getError(error, "Login failed."));
        }
    }
);

export const studentLogoutThunk = createAsyncThunk(
    "studentPortal/logout",
    async () => {
        try {
            await studentService.studentLogout();
        } catch {
            // The session is cleared on the client either way.
        }
    }
);

export const fetchStudentProfileThunk = createAsyncThunk(
    "studentPortal/fetchProfile",
    async (_, { rejectWithValue }) => {
        try {
            return await studentService.getStudentProfile();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your profile.")
            );
        }
    }
);

export const fetchPortalPeriodsThunk = createAsyncThunk(
    "studentPortal/fetchPeriods",
    async (_, { rejectWithValue }) => {
        try {
            return await studentService.getStudentAcademicPeriods();
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load academic periods.")
            );
        }
    }
);

export const fetchMyReportCardThunk = createAsyncThunk(
    "studentPortal/fetchReportCard",
    async (academicPeriodId, { rejectWithValue }) => {
        try {
            return await studentService.getMyReportCard(academicPeriodId);
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your results.")
            );
        }
    }
);

export const fetchMyAttendanceThunk = createAsyncThunk(
    "studentPortal/fetchAttendance",
    async (range, { rejectWithValue }) => {
        try {
            return await studentService.getMyAttendance(range);
        } catch (error) {
            return rejectWithValue(
                getError(error, "Could not load your attendance.")
            );
        }
    }
);


// ========================================
// SLICE
// ========================================

const initialState = {
    student: null,
    authChecked: false,

    periods: [],
    periodsStatus: "idle",
    periodsError: null,

    reportCard: null,
    // idle | loading | ready | empty | error
    reportCardStatus: "idle",
    reportCardError: null,

    attendance: null,
    attendanceStatus: "idle",
    attendanceError: null
};

const studentPortalSlice = createSlice({
    name: "studentPortal",
    initialState,

    reducers: {
        studentSessionExpired: (state) => {
            state.student = null;
            state.authChecked = true;
        },

        clearReportCard: (state) => {
            state.reportCard = null;
            state.reportCardStatus = "idle";
            state.reportCardError = null;
        }
    },

    extraReducers: (builder) => {
        builder

            // Login
            .addCase(studentLoginThunk.fulfilled, (state, action) => {
                state.student = action.payload;
                state.authChecked = true;
            })

            // Logout: reset everything but remember the check is done
            .addCase(studentLogoutThunk.fulfilled, () => ({
                ...initialState,
                authChecked: true
            }))

            // Profile
            .addCase(fetchStudentProfileThunk.fulfilled, (state, action) => {
                state.student = action.payload;
                state.authChecked = true;
            })
            .addCase(fetchStudentProfileThunk.rejected, (state) => {
                state.student = null;
                state.authChecked = true;
            })

            // Academic periods
            .addCase(fetchPortalPeriodsThunk.pending, (state) => {
                state.periodsStatus = "loading";
                state.periodsError = null;
            })
            .addCase(fetchPortalPeriodsThunk.fulfilled, (state, action) => {
                state.periods = action.payload;
                state.periodsStatus = "ready";
            })
            .addCase(fetchPortalPeriodsThunk.rejected, (state, action) => {
                state.periodsStatus = "error";
                state.periodsError = action.payload?.message;
            })

            // Report card
            .addCase(fetchMyReportCardThunk.pending, (state) => {
                state.reportCardStatus = "loading";
                state.reportCardError = null;
            })
            .addCase(fetchMyReportCardThunk.fulfilled, (state, action) => {
                state.reportCard = action.payload;
                state.reportCardStatus =
                    action.payload.subjects.length > 0 ? "ready" : "empty";
            })
            .addCase(fetchMyReportCardThunk.rejected, (state, action) => {
                state.reportCard = null;

                // The backend returns 404 while nothing is published yet.
                if (action.payload?.status === 404) {
                    state.reportCardStatus = "empty";
                } else {
                    state.reportCardStatus = "error";
                    state.reportCardError = action.payload?.message;
                }
            })

            // Attendance
            .addCase(fetchMyAttendanceThunk.pending, (state) => {
                state.attendanceStatus = "loading";
                state.attendanceError = null;
            })
            .addCase(fetchMyAttendanceThunk.fulfilled, (state, action) => {
                state.attendance = action.payload;
                state.attendanceStatus = "ready";
            })
            .addCase(fetchMyAttendanceThunk.rejected, (state, action) => {
                state.attendanceStatus = "error";
                state.attendanceError = action.payload?.message;
            });
    }
});

export const { studentSessionExpired, clearReportCard } =
    studentPortalSlice.actions;

export default studentPortalSlice.reducer;