
import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
    getAllStudents,
    getStudentById,
    registerStudent,
    updateStudent,
    deleteStudent,
    getStudentGenderStatistics,
    getStudentsByClassStatistics,
    getMonthlyStudentStatistics,
    getStudentAgeStatistics,
    getAdminStudentReportCard,
    getStudentEndOfSessionSummary,
    getStudentGraduationHistory,
    getAllClasses,
    getClassById
} from "../../services/admin/studentService";


// ======================================
// FETCH ALL CLASSES
// ======================================

export const fetchAllClasses = createAsyncThunk(
    "studentManagement/fetchAllClasses",
    async (_, { rejectWithValue }) => {
        try {
            return await getAllClasses();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch classes"
            );
        }
    }
);


// ======================================
// FETCH CLASS BY ID
// ======================================

export const fetchClassById = createAsyncThunk(
    "studentManagement/fetchClassById",
    async (classId, { rejectWithValue }) => {
        try {
            return await getClassById(classId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch class"
            );
        }
    }
);


// ======================================
// FETCH ALL STUDENTS
// ======================================

export const fetchAllStudents = createAsyncThunk(
    "studentManagement/fetchAllStudents",
    async ({ page = 1, limit = 20 } = {}, { rejectWithValue }) => {
        try {
            return await getAllStudents(page, limit);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch students"
            );
        }
    }
);


// ======================================
// FETCH STUDENT BY ID
// ======================================

export const fetchStudentById = createAsyncThunk(
    "studentManagement/fetchStudentById",
    async (studentId, { rejectWithValue }) => {
        try {
            return await getStudentById(studentId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch student"
            );
        }
    }
);


// ======================================
// REGISTER STUDENT
// ======================================

export const registerStudentByAdmin = createAsyncThunk(
    "studentManagement/registerStudent",
    async (studentData, { rejectWithValue }) => {
        try {
            // studentData must contain class_id.
            return await registerStudent(studentData);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to register student"
            );
        }
    }
);


// ======================================
// UPDATE STUDENT
// ======================================

export const updateStudentById = createAsyncThunk(
    "studentManagement/updateStudent",
    async ({ studentId, studentData }, { rejectWithValue }) => {
        try {
            // studentData must contain class_id.
            return await updateStudent(studentId, studentData);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to update student"
            );
        }
    }
);


// ======================================
// DELETE STUDENT
// ======================================

export const deleteStudentById = createAsyncThunk(
    "studentManagement/deleteStudent",
    async (studentId, { rejectWithValue }) => {
        try {
            await deleteStudent(studentId);
            return studentId;
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to delete student"
            );
        }
    }
);


// ======================================
// FETCH STUDENT GENDER STATISTICS
// ======================================

export const fetchStudentGenderStatistics = createAsyncThunk(
    "studentManagement/fetchStudentGenderStatistics",
    async (_, { rejectWithValue }) => {
        try {
            return await getStudentGenderStatistics();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch student gender statistics"
            );
        }
    }
);


// ======================================
// FETCH STUDENTS BY CLASS STATISTICS
// ======================================

export const fetchStudentsByClassStatistics = createAsyncThunk(
    "studentManagement/fetchStudentsByClassStatistics",
    async (_, { rejectWithValue }) => {
        try {
            return await getStudentsByClassStatistics();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch students by class"
            );
        }
    }
);


// ======================================
// FETCH MONTHLY STUDENT STATISTICS
// ======================================

export const fetchMonthlyStudentStatistics = createAsyncThunk(
    "studentManagement/fetchMonthlyStudentStatistics",
    async (_, { rejectWithValue }) => {
        try {
            return await getMonthlyStudentStatistics();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch monthly enrollment statistics"
            );
        }
    }
);


// ======================================
// FETCH STUDENT AGE STATISTICS
// ======================================

export const fetchStudentAgeStatistics = createAsyncThunk(
    "studentManagement/fetchStudentAgeStatistics",
    async (_, { rejectWithValue }) => {
        try {
            return await getStudentAgeStatistics();
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch student age statistics"
            );
        }
    }
);


// ======================================
// FETCH ADMIN STUDENT REPORT CARD
// ======================================

export const fetchAdminStudentReportCard = createAsyncThunk(
    "studentManagement/fetchAdminStudentReportCard",
    async ({ studentId, academicPeriodId }, { rejectWithValue }) => {
        try {
            return await getAdminStudentReportCard(
                studentId,
                academicPeriodId
            );
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch student report card"
            );
        }
    }
);


// ======================================
// FETCH STUDENT END-OF-SESSION SUMMARY
// ======================================

export const fetchStudentEndOfSessionSummary = createAsyncThunk(
    "studentManagement/fetchStudentEndOfSessionSummary",
    async ({ studentId, academicYear }, { rejectWithValue }) => {
        try {
            return await getStudentEndOfSessionSummary(
                studentId,
                academicYear
            );
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch end-of-session summary"
            );
        }
    }
);


// ======================================
// FETCH STUDENT GRADUATION HISTORY
// ======================================

export const fetchStudentGraduationHistory = createAsyncThunk(
    "studentManagement/fetchStudentGraduationHistory",
    async (studentId, { rejectWithValue }) => {
        try {
            return await getStudentGraduationHistory(studentId);
        } catch (error) {
            return rejectWithValue(
                error.response?.data?.message ||
                error.message ||
                "Failed to fetch student graduation history"
            );
        }
    }
);


// ======================================
// RESPONSE HELPERS
// ======================================

// Handles common API response structures.

const extractArray = (response, propertyName) => {
    if (Array.isArray(response)) {
        return response;
    }

    if (Array.isArray(response?.[propertyName])) {
        return response[propertyName];
    }

    if (Array.isArray(response?.data)) {
        return response.data;
    }

    if (Array.isArray(response?.data?.[propertyName])) {
        return response.data[propertyName];
    }

    return [];
};


// ======================================
// INITIAL STATE
// ======================================

const initialState = {

    // Classes
    classes: [],
    selectedClass: null,
    classesLoading: false,
    classDetailsLoading: false,
    classesError: null,
    classDetailsError: null,

    // Students
    students: [],
    selectedStudent: null,

    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,

    loading: false,
    detailsLoading: false,
    registering: false,
    updating: false,
    deleting: false,

    error: null,
    detailsError: null,
    registerError: null,
    updateError: null,
    deleteError: null,

    // Student statistics
    genderStatistics: [],
    classStatistics: [],
    monthlyStatistics: [],
    ageStatistics: [],

    genderStatisticsLoading: false,
    classStatisticsLoading: false,
    monthlyStatisticsLoading: false,
    ageStatisticsLoading: false,

    genderStatisticsError: null,
    classStatisticsError: null,
    monthlyStatisticsError: null,
    ageStatisticsError: null,

    // Report card
    studentReportCard: null,
    reportCardLoading: false,
    reportCardError: null,

    // End-of-session summary
    studentEndOfSessionSummary: null,
    endOfSessionLoading: false,
    endOfSessionError: null,

    // Graduation history
    studentGraduationHistory: [],
    graduationHistoryLoading: false,
    graduationHistoryError: null
};


// ======================================
// STUDENT MANAGEMENT SLICE
// ======================================

const studentManagementSlice = createSlice({

    name: "studentManagement",

    initialState,

    reducers: {

        clearSelectedStudent: (state) => {
            state.selectedStudent = null;
            state.detailsError = null;
        },

        clearSelectedClass: (state) => {
            state.selectedClass = null;
            state.classDetailsError = null;
        },

        clearStudentErrors: (state) => {
            state.error = null;
            state.detailsError = null;
            state.registerError = null;
            state.updateError = null;
            state.deleteError = null;
        },

        clearStudentStatisticsErrors: (state) => {
            state.genderStatisticsError = null;
            state.classStatisticsError = null;
            state.monthlyStatisticsError = null;
            state.ageStatisticsError = null;
        },

        clearClassesError: (state) => {
            state.classesError = null;
            state.classDetailsError = null;
        },

        clearStudentReportCard: (state) => {
            state.studentReportCard = null;
            state.reportCardError = null;
        },

        clearStudentEndOfSessionSummary: (state) => {
            state.studentEndOfSessionSummary = null;
            state.endOfSessionError = null;
        },

        clearStudentGraduationHistory: (state) => {
            state.studentGraduationHistory = [];
            state.graduationHistoryError = null;
        }
    },


    // ======================================
    // EXTRA REDUCERS
    // ======================================

    extraReducers: (builder) => {

        // ======================================
        // FETCH ALL CLASSES
        // ======================================

        builder
            .addCase(fetchAllClasses.pending, (state) => {
                state.classesLoading = true;
                state.classesError = null;
            })

            .addCase(fetchAllClasses.fulfilled, (state, action) => {

                state.classesLoading = false;

                const response = action.payload;

                if (Array.isArray(response)) {
                    state.classes = response;
                } else if (Array.isArray(response?.classes)) {
                    state.classes = response.classes;
                } else if (Array.isArray(response?.data)) {
                    state.classes = response.data;
                } else if (Array.isArray(response?.data?.classes)) {
                    state.classes = response.data.classes;
                } else {
                    state.classes = [];
                    state.classesError =
                        "The server returned an invalid classes response.";
                }

            })

            .addCase(fetchAllClasses.rejected, (state, action) => {
                state.classesLoading = false;
                state.classesError =
                    action.payload || "Failed to fetch classes";
            });


        // ======================================
        // FETCH CLASS BY ID
        // ======================================

        builder
            .addCase(fetchClassById.pending, (state) => {
                state.classDetailsLoading = true;
                state.classDetailsError = null;
                state.selectedClass = null;
            })

            .addCase(fetchClassById.fulfilled, (state, action) => {

                state.classDetailsLoading = false;

                const response = action.payload;

                state.selectedClass =
                    response?.data?.class ||
                    response?.data ||
                    response?.class ||
                    response;

            })

            .addCase(fetchClassById.rejected, (state, action) => {
                state.classDetailsLoading = false;
                state.classDetailsError =
                    action.payload || "Failed to fetch class";
            });


        // ======================================
        // FETCH ALL STUDENTS
        // ======================================

        builder
            .addCase(fetchAllStudents.pending, (state) => {
                state.loading = true;
                state.error = null;
            })

            
.addCase(fetchAllStudents.fulfilled, (state, action) => {
    state.loading = false;

    const response = action.payload;

    // Support both direct and wrapped backend responses.
    const result =
        response?.data?.data ||
        response?.data ||
        response;

    const pagination =
        result?.pagination ||
        result?.data ||
        result;

    // Extract student records.
    state.students = extractArray(result, "students");

    // Current page.
    state.page =
        Number(pagination?.page) ||
        Number(action.meta.arg?.page) ||
        1;

    // Keep the requested page limit.
    state.limit =
        Number(pagination?.limit) ||
        Number(action.meta.arg?.limit) ||
        state.limit ||
        20;

    // Total number of registered students.
    state.total = Number(pagination?.total) || 0;

    // Calculate total pages correctly.
    state.totalPages =
        Number(pagination?.totalPages) ||
        Math.ceil(state.total / state.limit);
})


            .addCase(fetchAllStudents.rejected, (state, action) => {
                state.loading = false;
                state.error = action.payload || "Failed to fetch students";
            });


        // ======================================
        // FETCH STUDENT BY ID
        // ======================================

        builder
            .addCase(fetchStudentById.pending, (state) => {
                state.detailsLoading = true;
                state.detailsError = null;
                state.selectedStudent = null;
            })

            .addCase(fetchStudentById.fulfilled, (state, action) => {
                state.detailsLoading = false;

                state.selectedStudent =
                    action.payload?.data?.student ||
                    action.payload?.data ||
                    action.payload?.student ||
                    action.payload;
            })

            .addCase(fetchStudentById.rejected, (state, action) => {
                state.detailsLoading = false;
                state.detailsError =
                    action.payload || "Failed to fetch student";
            });


        // ======================================
        // REGISTER STUDENT
        // ======================================

        builder
            .addCase(registerStudentByAdmin.pending, (state) => {
                state.registering = true;
                state.registerError = null;
            })

            .addCase(registerStudentByAdmin.fulfilled, (state) => {
                state.registering = false;
            })

            .addCase(registerStudentByAdmin.rejected, (state, action) => {
                state.registering = false;
                state.registerError =
                    action.payload || "Failed to register student";
            });


        // ======================================
        // UPDATE STUDENT
        // ======================================

        builder
            .addCase(updateStudentById.pending, (state) => {
                state.updating = true;
                state.updateError = null;
            })

            .addCase(updateStudentById.fulfilled, (state, action) => {

                state.updating = false;

                const response = action.payload;

                const updatedStudent =
                    response?.data?.student ||
                    response?.data ||
                    response?.student ||
                    response;

                if (updatedStudent?.id) {

                    state.selectedStudent = updatedStudent;

                    state.students = state.students.map((student) =>
                        student.id === updatedStudent.id
                            ? updatedStudent
                            : student
                    );

                }

            })

            .addCase(updateStudentById.rejected, (state, action) => {
                state.updating = false;
                state.updateError =
                    action.payload || "Failed to update student";
            });


        // ======================================
        // DELETE STUDENT
        // ======================================

        builder
            .addCase(deleteStudentById.pending, (state) => {
                state.deleting = true;
                state.deleteError = null;
            })

            .addCase(deleteStudentById.fulfilled, (state, action) => {

                state.deleting = false;

                state.students = state.students.filter(
                    (student) => student.id !== action.payload
                );

                state.total = Math.max(0, state.total - 1);

            })

            .addCase(deleteStudentById.rejected, (state, action) => {
                state.deleting = false;
                state.deleteError =
                    action.payload || "Failed to delete student";
            });


        // ======================================
        // STUDENT GENDER STATISTICS
        // ======================================

        builder
            .addCase(fetchStudentGenderStatistics.pending, (state) => {
                state.genderStatisticsLoading = true;
                state.genderStatisticsError = null;
            })

            .addCase(fetchStudentGenderStatistics.fulfilled, (state, action) => {
                state.genderStatisticsLoading = false;
                state.genderStatistics = extractArray(action.payload, "statistics");
            })

            .addCase(fetchStudentGenderStatistics.rejected, (state, action) => {
                state.genderStatisticsLoading = false;
                state.genderStatisticsError =
                    action.payload || "Failed to fetch gender statistics";
            });


        // ======================================
        // STUDENTS BY CLASS STATISTICS
        // ======================================

        builder
            .addCase(fetchStudentsByClassStatistics.pending, (state) => {
                state.classStatisticsLoading = true;
                state.classStatisticsError = null;
            })

            .addCase(fetchStudentsByClassStatistics.fulfilled, (state, action) => {
                state.classStatisticsLoading = false;
                state.classStatistics = extractArray(action.payload, "statistics");
            })

            .addCase(fetchStudentsByClassStatistics.rejected, (state, action) => {
                state.classStatisticsLoading = false;
                state.classStatisticsError =
                    action.payload || "Failed to fetch class statistics";
            });


        // ======================================
        // MONTHLY ENROLLMENT STATISTICS
        // ======================================

        builder
            .addCase(fetchMonthlyStudentStatistics.pending, (state) => {
                state.monthlyStatisticsLoading = true;
                state.monthlyStatisticsError = null;
            })

            .addCase(fetchMonthlyStudentStatistics.fulfilled, (state, action) => {
                state.monthlyStatisticsLoading = false;
                state.monthlyStatistics = extractArray(action.payload, "statistics");
            })

            .addCase(fetchMonthlyStudentStatistics.rejected, (state, action) => {
                state.monthlyStatisticsLoading = false;
                state.monthlyStatisticsError =
                    action.payload || "Failed to fetch monthly statistics";
            });


        // ======================================
        // STUDENT AGE STATISTICS
        // ======================================

        builder
            .addCase(fetchStudentAgeStatistics.pending, (state) => {
                state.ageStatisticsLoading = true;
                state.ageStatisticsError = null;
            })

            .addCase(fetchStudentAgeStatistics.fulfilled, (state, action) => {
                state.ageStatisticsLoading = false;
                state.ageStatistics = extractArray(action.payload, "statistics");
            })

            .addCase(fetchStudentAgeStatistics.rejected, (state, action) => {
                state.ageStatisticsLoading = false;
                state.ageStatisticsError =
                    action.payload || "Failed to fetch age statistics";
            });


        // ======================================
        // ADMIN STUDENT REPORT CARD
        // ======================================

        builder
            .addCase(fetchAdminStudentReportCard.pending, (state) => {
                state.reportCardLoading = true;
                state.reportCardError = null;
                state.studentReportCard = null;
            })

            .addCase(fetchAdminStudentReportCard.fulfilled, (state, action) => {
                state.reportCardLoading = false;

                state.studentReportCard =
                    action.payload?.data || action.payload;
            })

            .addCase(fetchAdminStudentReportCard.rejected, (state, action) => {
                state.reportCardLoading = false;
                state.reportCardError =
                    action.payload || "Failed to fetch report card";
            });


        // ======================================
        // END-OF-SESSION SUMMARY
        // ======================================

        builder
            .addCase(fetchStudentEndOfSessionSummary.pending, (state) => {
                state.endOfSessionLoading = true;
                state.endOfSessionError = null;
                state.studentEndOfSessionSummary = null;
            })

            .addCase(fetchStudentEndOfSessionSummary.fulfilled, (state, action) => {
                state.endOfSessionLoading = false;
                state.studentEndOfSessionSummary = action.payload;
            })

            .addCase(fetchStudentEndOfSessionSummary.rejected, (state, action) => {
                state.endOfSessionLoading = false;
                state.endOfSessionError =
                    action.payload || "Failed to fetch end-of-session summary";
            });


        // ======================================
        // GRADUATION HISTORY
        // ======================================

        builder
            .addCase(fetchStudentGraduationHistory.pending, (state) => {
                state.graduationHistoryLoading = true;
                state.graduationHistoryError = null;
                state.studentGraduationHistory = [];
            })

            .addCase(fetchStudentGraduationHistory.fulfilled, (state, action) => {
                state.graduationHistoryLoading = false;

                state.studentGraduationHistory =
                    extractArray(action.payload, "history");
            })

            .addCase(fetchStudentGraduationHistory.rejected, (state, action) => {
                state.graduationHistoryLoading = false;
                state.graduationHistoryError =
                    action.payload || "Failed to fetch graduation history";
            });

    }
});


// ======================================
// EXPORT ACTIONS
// ======================================

export const {
    clearSelectedStudent,
    clearSelectedClass,
    clearStudentErrors,
    clearStudentStatisticsErrors,
    clearClassesError,
    clearStudentReportCard,
    clearStudentEndOfSessionSummary,
    clearStudentGraduationHistory
} = studentManagementSlice.actions;


// ======================================
// EXPORT REDUCER
// ======================================

export default studentManagementSlice.reducer;
