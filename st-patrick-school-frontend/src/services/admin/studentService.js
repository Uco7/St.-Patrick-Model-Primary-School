import api from "../api";

// ========================================
// GET ALL STUDENTS
// ========================================

export const getAllStudents = async (page = 1, limit = 20) => {
    const response = await api.get(
        `/get/all/students?page=${page}&limit=${limit}`
    );
    return response.data;
};

// ========================================
// GET STUDENT BY ID
// ========================================

export const getStudentById = async (studentId) => {
    const response = await api.get(`/get/student/${studentId}`);
    return response.data;
};

// ========================================
// REGISTER STUDENT
// ========================================

export const registerStudent = async (studentData) => {
    const response = await api.post("/register/students", studentData);
    return response.data;
};

// ========================================
// UPDATE STUDENT
// ========================================

export const updateStudent = async (studentId, studentData) => {
    const response = await api.put(
        `/update/student/${studentId}`,
        studentData
    );
    return response.data;
};

// ========================================
// DELETE STUDENT
// ========================================

export const deleteStudent = async (studentId) => {
    const response = await api.delete(`/delete/student/${studentId}`);
    return response.data;
};

// ========================================
// GET ALL SCHOOL CLASSES
// ========================================

export const getAllClasses = async () => {
    const response = await api.get("/classes");
    return response.data;
};

// ========================================
// GET SCHOOL CLASS BY ID
// ========================================

export const getClassById = async (classId) => {
    const response = await api.get(`/classes/${classId}`);
    return response.data;
};

// ========================================
// GET STUDENTS IN A SELECTED CLASS
// ========================================

export const getStudentsByClass = async (
    classId,
    page = 1,
    limit = 100
) => {
    const response = await api.get(
        `/classes/${classId}/students?page=${page}&limit=${limit}`
    );
    return response.data;
};

// ========================================
// GET SUBJECTS IN A SELECTED CLASS
// ========================================

export const getClassSubjectsById = async (classId) => {
    const response = await api.get(`/classes/${classId}/subjects`);
    return response.data;
};

// ========================================
// STUDENT GENDER STATISTICS
// ========================================

export const getStudentGenderStatistics = async () => {
    const response = await api.get("/students/statistics/gender");
    return response.data;
};

// ========================================
// STUDENTS BY CLASS STATISTICS
// ========================================

export const getStudentsByClassStatistics = async () => {
    const response = await api.get("/students/statistics/class");
    return response.data;
};

// ========================================
// MONTHLY STUDENT STATISTICS
// ========================================

export const getMonthlyStudentStatistics = async () => {
    const response = await api.get("/students/statistics/monthly");
    return response.data;
};

// ========================================
// STUDENT AGE STATISTICS
// ========================================

export const getStudentAgeStatistics = async () => {
    const response = await api.get("/students/statistics/age");
    return response.data;
};

// ========================================
// ADMIN STUDENT REPORT CARD
// ========================================

export const getAdminStudentReportCard = async (
    studentId,
    academicPeriodId
) => {
    const response = await api.get(
        `/admin/student/${studentId}/report-card?academic_period_id=${academicPeriodId}`
    );
    return response.data;
};

// ========================================
// STUDENT END-OF-SESSION SUMMARY
// ========================================

export const getStudentEndOfSessionSummary = async (
    studentId,
    academicYear
) => {
    const response = await api.get(
        `/admin/students/${studentId}/end-of-session?academic_year=${encodeURIComponent(academicYear)}`
    );
    return response.data;
};

// ========================================
// STUDENT GRADUATION HISTORY
// ========================================

export const getStudentGraduationHistory = async (studentId) => {
    const response = await api.get(
        `/admin/students/graduations/history/${studentId}`
    );
    return response.data;
};

// ========================================
// ADMIN UPLOAD STUDENT RESULTS
// ========================================

export const uploadAdminStudentResults = async (resultData) => {
    const response = await api.post(
        "/admin/student-results/upload",
        resultData
    );
    return response.data;
};

// ========================================
// GET ALL ACADEMIC PERIODS
// ========================================

export const getAllAcademicPeriods = async () => {
    const response = await api.get("/admin/academic-periods");
    return response.data;
};

// ========================================
// EXISTING CLASS-NAME SUBJECT LOOKUP
// ========================================

export const getClassSubjects = async (className) => {
    const response = await api.get(
        `/admin/class-subjects/${encodeURIComponent(className)}`
    );
    return response.data;
};

// ========================================
// RESULT REVIEW / PUBLISHED RESULTS: separate admin queues
// ========================================

export const getSubmittedResultSubmissions = async (view = "review") => {
    const response = await api.get(
        "/admin/student-results/submissions",
        { params: { view } }
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: GET STUDENTS AND SCORES
// FOR ONE SUBMISSION
// ========================================

export const getResultsForReview = async (submissionId, view = "review") => {
    const response = await api.get(
        `/admin/student-results/submissions/${submissionId}`,
        { params: { view } }
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: APPROVE SUBMISSION
// admin_comment is optional
// ========================================

export const approveResultSubmission = async (
    submissionId,
    admin_comment
) => {
    const response = await api.patch(
        `/admin/student-results/submissions/${submissionId}/approve`,
        { admin_comment }
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: REJECT SUBMISSION
// admin_comment is required
// ========================================

export const rejectResultSubmission = async (
    submissionId,
    admin_comment
) => {
    const response = await api.patch(
        `/admin/student-results/submissions/${submissionId}/reject`,
        { admin_comment }
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: PUBLISH ONE SUBJECT
// admin_comment is optional
// ========================================

export const publishResultSubmission = async (
    submissionId,
    admin_comment
) => {
    const response = await api.patch(
        `/admin/student-results/submissions/${submissionId}/publish`,
        { admin_comment }
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: CLASS SUMMARY
// subject status, scores, averages, positions
// ========================================

export const getClassResultSummary = async (classId, academicPeriodId) => {
    const response = await api.get(
        `/admin/student-results/class-summary?class_id=${classId}&academic_period_id=${academicPeriodId}`
    );
    return response.data;
};

// ========================================
// RESULT REVIEW: PUBLISH WHOLE CLASS
// ========================================

export const publishClassResults = async (
    classId,
    academicPeriodId,
    admin_comment
) => {
    const response = await api.patch(
        "/admin/student-results/class-publish",
        {
            class_id: classId,
            academic_period_id: academicPeriodId,
            admin_comment
        }
    );
    return response.data;
};

export const publishStudentReportCard = async (studentId, academicPeriodId, adminComment) => {
    const response = await api.patch("/admin/student-results/student-publish", {
        student_id: studentId,
        academic_period_id: academicPeriodId,
        admin_comment: adminComment
    });
    return response.data;
};

export const rejectStudentReportCard = async (studentId, academicPeriodId, adminComment) => {
    const response = await api.patch("/admin/student-results/student-reject", {
        student_id: studentId,
        academic_period_id: academicPeriodId,
        admin_comment: adminComment
    });
    return response.data;
};
