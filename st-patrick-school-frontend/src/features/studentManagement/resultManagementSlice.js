import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";

import {
    uploadAdminStudentResults,
    getAllAcademicPeriods,
    getAllClasses,
    getStudentsByClass,
    getClassSubjectsById,
    getSubmittedResultSubmissions,
    getResultsForReview,
    approveResultSubmission,
    rejectResultSubmission,
    publishResultSubmission,
    getClassResultSummary,
    publishClassResults
} from "../../services/admin/studentService";

// ========================================
// HELPERS
// ========================================

const getErrorMessage = (error, fallback) =>
    error.response?.data?.message ||
    error.response?.data?.error ||
    error.message ||
    fallback;

const makeThunk = (name, request, fallback) =>
    createAsyncThunk(
        `resultManagement/${name}`,
        async (argument, { rejectWithValue }) => {
            try {
                return await request(argument);
            } catch (error) {
                return rejectWithValue(getErrorMessage(error, fallback));
            }
        }
    );

// Backend returns submission_id; older code used id.
const submissionKey = (item) => String(item.submission_id ?? item.id);

// ========================================
// THUNKS
// ========================================

export const uploadAdminStudentResultsThunk = makeThunk(
    "uploadAdminStudentResults",
    (resultData) => uploadAdminStudentResults(resultData),
    "Failed to upload student results"
);

export const fetchAcademicPeriodsThunk = makeThunk(
    "fetchAcademicPeriods",
    () => getAllAcademicPeriods(),
    "Failed to fetch academic periods"
);

export const fetchAllClassesThunk = makeThunk(
    "fetchAllClasses",
    () => getAllClasses(),
    "Failed to fetch school classes"
);

export const fetchStudentsByClassThunk = makeThunk(
    "fetchStudentsByClass",
    (classId) => getStudentsByClass(classId),
    "Failed to fetch students"
);

export const fetchClassSubjectsThunk = makeThunk(
    "fetchClassSubjects",
    (classId) => getClassSubjectsById(classId),
    "Failed to fetch class subjects"
);

export const fetchResultSubmissionsThunk = makeThunk(
    "fetchResultSubmissions",
    (view) => getSubmittedResultSubmissions(view || "review"),
    "Failed to fetch result submissions"
);

export const fetchResultsForReviewThunk = makeThunk(
    "fetchResultsForReview",
    (argument) => {
        const submissionId = typeof argument === "object"
            ? argument.submissionId
            : argument;
        const view = typeof argument === "object"
            ? argument.view
            : "review";
        return getResultsForReview(submissionId, view || "review");
    },
    "Failed to fetch results for review"
);

// payload: { submissionId, admin_comment? }
export const approveResultSubmissionThunk = makeThunk(
    "approveResultSubmission",
    async ({ submissionId, admin_comment }) => ({
        submissionId,
        response: await approveResultSubmission(submissionId, admin_comment)
    }),
    "Failed to approve submission"
);

// payload: { submissionId, admin_comment }
export const rejectResultSubmissionThunk = makeThunk(
    "rejectResultSubmission",
    async ({ submissionId, admin_comment }) => ({
        submissionId,
        response: await rejectResultSubmission(submissionId, admin_comment)
    }),
    "Failed to reject submission"
);

// payload: { submissionId, admin_comment? }
export const publishResultSubmissionThunk = makeThunk(
    "publishResultSubmission",
    async ({ submissionId, admin_comment }) => ({
        submissionId,
        response: await publishResultSubmission(submissionId, admin_comment)
    }),
    "Failed to publish submission"
);

// payload: { classId, academicPeriodId }
export const fetchClassSummaryThunk = makeThunk(
    "fetchClassSummary",
    ({ classId, academicPeriodId }) =>
        getClassResultSummary(classId, academicPeriodId),
    "Failed to load class results"
);

// payload: { classId, academicPeriodId, admin_comment? }
export const publishClassResultsThunk = makeThunk(
    "publishClassResults",
    ({ classId, academicPeriodId, admin_comment }) =>
        publishClassResults(classId, academicPeriodId, admin_comment),
    "Failed to publish class results"
);

// ========================================
// INITIAL STATE
// ========================================

const initialState = {
    // Upload
    uploading: false,
    uploadSuccess: false,
    uploadedResults: null,
    error: null,

    // Academic periods
    academicPeriods: [],
    loadingAcademicPeriods: false,
    academicPeriodsError: null,

    // Classes
    classes: [],
    loadingClasses: false,
    classesError: null,

    // Students
    classStudents: [],
    loadingClassStudents: false,
    classStudentsError: null,

    // Subjects
    classSubjects: [],
    loadingClassSubjects: false,
    classSubjectsError: null,

    // Result review: all submissions (teacher + admin-uploaded)
    resultSubmissions: [],
    loadingSubmissions: false,
    submissionsError: null,

    reviewResults: [],
    loadingReviewResults: false,
    reviewResultsError: null,

    reviewingAction: false,
    reviewActionError: null,
    reviewActionSuccess: false,

    // Class-wide summary and publication
    classSummary: null,
    loadingClassSummary: false,
    classSummaryError: null,

    publishingClass: false,
    classPublishError: null,
    classPublishSuccess: false
};

const setSubmissionStatus = (state, submissionId, status) => {
    const id = String(submissionId);

    state.resultSubmissions = state.resultSubmissions.map((item) =>
        submissionKey(item) === id ? { ...item, status } : item
    );
};

// ========================================
// SLICE
// ========================================

const resultManagementSlice = createSlice({
    name: "resultManagement",
    initialState,

    reducers: {
        clearUploadStatus: (state) => {
            state.uploading = false;
            state.uploadSuccess = false;
            state.uploadedResults = null;
            state.error = null;
        },

        clearClassStudents: (state) => {
            state.classStudents = [];
            state.loadingClassStudents = false;
            state.classStudentsError = null;
        },

        clearClassSubjects: (state) => {
            state.classSubjects = [];
            state.loadingClassSubjects = false;
            state.classSubjectsError = null;
        },

        clearClassSelection: (state) => {
            state.classStudents = [];
            state.classSubjects = [];
            state.loadingClassStudents = false;
            state.loadingClassSubjects = false;
            state.classStudentsError = null;
            state.classSubjectsError = null;
        },

        clearReviewSelection: (state) => {
            state.reviewResults = [];
            state.reviewResultsError = null;
            state.reviewActionError = null;
            state.reviewActionSuccess = false;
        },

        clearReviewActionStatus: (state) => {
            state.reviewActionError = null;
            state.reviewActionSuccess = false;
        },

        clearClassSummary: (state) => {
            state.classSummary = null;
            state.loadingClassSummary = false;
            state.classSummaryError = null;
            state.publishingClass = false;
            state.classPublishError = null;
            state.classPublishSuccess = false;
        },

        clearClassPublishStatus: (state) => {
            state.classPublishError = null;
            state.classPublishSuccess = false;
        }
    },

    extraReducers: (builder) => {
        builder

            // UPLOAD RESULTS
            .addCase(uploadAdminStudentResultsThunk.pending, (state) => {
                state.uploading = true;
                state.uploadSuccess = false;
                state.uploadedResults = null;
                state.error = null;
            })
            .addCase(uploadAdminStudentResultsThunk.fulfilled, (state, action) => {
                state.uploading = false;
                state.uploadSuccess = true;
                state.uploadedResults = action.payload.data;
                state.error = null;
            })
            .addCase(uploadAdminStudentResultsThunk.rejected, (state, action) => {
                state.uploading = false;
                state.uploadSuccess = false;
                state.error = action.payload || "Failed to upload results";
            })

            // ACADEMIC PERIODS
            .addCase(fetchAcademicPeriodsThunk.pending, (state) => {
                state.loadingAcademicPeriods = true;
                state.academicPeriodsError = null;
            })
            .addCase(fetchAcademicPeriodsThunk.fulfilled, (state, action) => {
                state.loadingAcademicPeriods = false;
                state.academicPeriods = action.payload.data || [];
            })
            .addCase(fetchAcademicPeriodsThunk.rejected, (state, action) => {
                state.loadingAcademicPeriods = false;
                state.academicPeriodsError = action.payload;
            })

            // CLASSES
            .addCase(fetchAllClassesThunk.pending, (state) => {
                state.loadingClasses = true;
                state.classesError = null;
            })
            .addCase(fetchAllClassesThunk.fulfilled, (state, action) => {
                state.loadingClasses = false;
                state.classes = action.payload.data || [];
            })
            .addCase(fetchAllClassesThunk.rejected, (state, action) => {
                state.loadingClasses = false;
                state.classesError = action.payload;
            })

            // STUDENTS
            .addCase(fetchStudentsByClassThunk.pending, (state) => {
                state.loadingClassStudents = true;
                state.classStudents = [];
                state.classStudentsError = null;
            })
            .addCase(fetchStudentsByClassThunk.fulfilled, (state, action) => {
                state.loadingClassStudents = false;
                state.classStudents = action.payload.data?.students || [];
            })
            .addCase(fetchStudentsByClassThunk.rejected, (state, action) => {
                state.loadingClassStudents = false;
                state.classStudentsError = action.payload;
            })

            // CLASS SUBJECTS
            .addCase(fetchClassSubjectsThunk.pending, (state) => {
                state.loadingClassSubjects = true;
                state.classSubjects = [];
                state.classSubjectsError = null;
            })
            .addCase(fetchClassSubjectsThunk.fulfilled, (state, action) => {
                state.loadingClassSubjects = false;
                state.classSubjects = action.payload.data?.subjects || [];
            })
            .addCase(fetchClassSubjectsThunk.rejected, (state, action) => {
                state.loadingClassSubjects = false;
                state.classSubjectsError = action.payload;
            })

            // FETCH SUBMISSIONS
            .addCase(fetchResultSubmissionsThunk.pending, (state) => {
                state.loadingSubmissions = true;
                state.submissionsError = null;
            })
            .addCase(fetchResultSubmissionsThunk.fulfilled, (state, action) => {
                state.loadingSubmissions = false;
                state.resultSubmissions = action.payload.data || [];
            })
            .addCase(fetchResultSubmissionsThunk.rejected, (state, action) => {
                state.loadingSubmissions = false;
                state.submissionsError = action.payload;
            })

            // FETCH REVIEW DETAILS
            .addCase(fetchResultsForReviewThunk.pending, (state) => {
                state.loadingReviewResults = true;
                state.reviewResults = [];
                state.reviewResultsError = null;
            })
            .addCase(fetchResultsForReviewThunk.fulfilled, (state, action) => {
                state.loadingReviewResults = false;
                state.reviewResults = action.payload.data || [];
            })
            .addCase(fetchResultsForReviewThunk.rejected, (state, action) => {
                state.loadingReviewResults = false;
                state.reviewResultsError = action.payload;
            })

            // APPROVE
            .addCase(approveResultSubmissionThunk.pending, (state) => {
                state.reviewingAction = true;
                state.reviewActionError = null;
                state.reviewActionSuccess = false;
            })
            .addCase(approveResultSubmissionThunk.fulfilled, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionSuccess = true;
                setSubmissionStatus(state, action.payload.submissionId, "approved");
            })
            .addCase(approveResultSubmissionThunk.rejected, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionError = action.payload;
            })

            // REJECT
            .addCase(rejectResultSubmissionThunk.pending, (state) => {
                state.reviewingAction = true;
                state.reviewActionError = null;
                state.reviewActionSuccess = false;
            })
            .addCase(rejectResultSubmissionThunk.fulfilled, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionSuccess = true;
                setSubmissionStatus(state, action.payload.submissionId, "rejected");
            })
            .addCase(rejectResultSubmissionThunk.rejected, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionError = action.payload;
            })

            // PUBLISH ONE SUBJECT
            .addCase(publishResultSubmissionThunk.pending, (state) => {
                state.reviewingAction = true;
                state.reviewActionError = null;
                state.reviewActionSuccess = false;
            })
            .addCase(publishResultSubmissionThunk.fulfilled, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionSuccess = true;
                setSubmissionStatus(state, action.payload.submissionId, "published");
            })
            .addCase(publishResultSubmissionThunk.rejected, (state, action) => {
                state.reviewingAction = false;
                state.reviewActionError = action.payload;
            })

            // CLASS SUMMARY
            .addCase(fetchClassSummaryThunk.pending, (state) => {
                state.loadingClassSummary = true;
                state.classSummaryError = null;
            })
            .addCase(fetchClassSummaryThunk.fulfilled, (state, action) => {
                state.loadingClassSummary = false;
                state.classSummary = action.payload.data || null;
            })
            .addCase(fetchClassSummaryThunk.rejected, (state, action) => {
                state.loadingClassSummary = false;
                state.classSummary = null;
                state.classSummaryError = action.payload;
            })

            // PUBLISH WHOLE CLASS
            .addCase(publishClassResultsThunk.pending, (state) => {
                state.publishingClass = true;
                state.classPublishError = null;
                state.classPublishSuccess = false;
            })
            .addCase(publishClassResultsThunk.fulfilled, (state) => {
                state.publishingClass = false;
                state.classPublishSuccess = true;
            })
            .addCase(publishClassResultsThunk.rejected, (state, action) => {
                state.publishingClass = false;
                state.classPublishError = action.payload;
            });
    }
});

export const {
    clearUploadStatus,
    clearClassStudents,
    clearClassSubjects,
    clearClassSelection,
    clearReviewSelection,
    clearReviewActionStatus,
    clearClassSummary,
    clearClassPublishStatus
} = resultManagementSlice.actions;

export default resultManagementSlice.reducer;
