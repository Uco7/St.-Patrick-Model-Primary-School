
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
    getAdminClassAttendanceReport,
    markAdminStudentAttendance,
    markAdminBulkStudentAttendance
} from "../../services/admin/attendanceService";


// ========================================
// FETCH CLASS ATTENDANCE
// ========================================

export const fetchClassAttendance = createAsyncThunk(
    "attendance/fetchClassAttendance",
    async ({ class_name, attendance_date }, thunkAPI) => {
        try {
            const response = await getAdminClassAttendanceReport(
                class_name,
                attendance_date
            );

            return response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to load class attendance"
            );
        }
    }
);


// ========================================
// MARK ONE STUDENT
// ========================================

export const markOneStudentAttendance = createAsyncThunk(
    "attendance/markOneStudent",
    async (attendance, thunkAPI) => {
        try {
            const response = await markAdminStudentAttendance(attendance);

            return response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to save student attendance"
            );
        }
    }
);


// ========================================
// MARK MULTIPLE STUDENTS
// ========================================

export const markBulkStudentAttendance = createAsyncThunk(
    "attendance/markBulkStudents",
    async (attendanceRecords, thunkAPI) => {
        try {
            const response = await markAdminBulkStudentAttendance(
                attendanceRecords
            );

            return response.data;
        } catch (error) {
            return thunkAPI.rejectWithValue(
                error.response?.data?.message ||
                "Unable to save bulk attendance"
            );
        }
    }
);


// ========================================
// INITIAL STATE
// ========================================

const initialState = {
    students: [],
    loading: false,
    saving: false,
    error: null,
    successMessage: null
};


// ========================================
// ATTENDANCE SLICE
// ========================================

const attendanceSlice = createSlice({
    name: "attendance",

    initialState,

    reducers: {
        clearAttendanceError: (state) => {
            state.error = null;
        },

        clearAttendanceMessage: (state) => {
            state.successMessage = null;
        },

        updateStudentAttendanceStatus: (state, action) => {
            const { student_id, status } = action.payload;

            const student = state.students.find(
                (student) => Number(student.student_id) === Number(student_id)
            );

            if (student) {
                student.status = status;
            }
        },

        clearClassAttendance: (state) => {
            state.students = [];
            state.error = null;
            state.successMessage = null;
        }
    },

    extraReducers: (builder) => {

        // FETCH CLASS ATTENDANCE
        builder
            .addCase(fetchClassAttendance.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            .addCase(fetchClassAttendance.fulfilled, (state, action) => {
                state.loading = false;
                state.students = action.payload;
            })

            .addCase(fetchClassAttendance.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload;
            });


        // MARK ONE STUDENT
        builder
            .addCase(markOneStudentAttendance.pending, (state) => {
                state.saving = true;
                state.error = null;
                state.successMessage = null;
            })

            .addCase(markOneStudentAttendance.fulfilled, (state, action) => {
                state.saving = false;
                state.successMessage =
                    action.payload.message ||
                    "Attendance saved successfully";
            })

            .addCase(markOneStudentAttendance.rejected, (state, action) => {
                state.saving = false;
                state.error = action.payload;
            });


        // MARK MULTIPLE STUDENTS
        builder
            .addCase(markBulkStudentAttendance.pending, (state) => {
                state.saving = true;
                state.error = null;
                state.successMessage = null;
            })

            .addCase(markBulkStudentAttendance.fulfilled, (state, action) => {
                state.saving = false;
                state.successMessage =
                    action.payload.message ||
                    "Bulk attendance saved successfully";
            })

            .addCase(markBulkStudentAttendance.rejected, (state, action) => {
                state.saving = false;
                state.error = action.payload;
            });
    }
});


// ========================================
// EXPORT ACTIONS
// ========================================

export const {
    clearAttendanceError,
    clearAttendanceMessage,
    updateStudentAttendanceStatus,
    clearClassAttendance
} = attendanceSlice.actions;


// ========================================
// EXPORT REDUCER
// ========================================

export default attendanceSlice.reducer;
