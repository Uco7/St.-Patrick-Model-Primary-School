import api from "../api";

// Marks a request as a teacher-portal request so a 401 only clears the
// teacher session (see the interceptor setup in api.js / store.js).
const teacherConfig = { portal: "teacher" };


// ========================================
// SMALL HELPERS
// ========================================

export const getApiMessage = (error, fallback) =>
    error?.response?.data?.message ||
    (!error?.response && error?.request
        ? "Unable to reach the server. Check your connection."
        : fallback);

export const getGrade = (total) => {
    if (total >= 70) return "A";
    if (total >= 60) return "B";
    if (total >= 50) return "C";
    if (total >= 45) return "D";
    if (total >= 40) return "E";
    return "F";
};

// "YYYY-MM-DD" for today in Nigeria.
export const getTodayInLagos = () =>
    new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(
        new Date()
    );

// Adds (or subtracts) days from a "YYYY-MM-DD" string.
export const shiftDate = (dateString, days) => {
    const [year, month, day] = dateString.split("-").map(Number);
    const date = new Date(Date.UTC(year, month - 1, day + days));

    return date.toISOString().split("T")[0];
};

export const formatDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    return date.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

export const capitalize = (text) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1) : "";

// Student rows may expose the id as student_id or id.
export const getStudentId = (student) => student?.student_id ?? student?.id;

export const getSubmissionId = (submission) =>
    submission?.submission_id ?? submission?.id;

// One entry per class the teacher is assigned to.
export const getAssignedClasses = (teacher) => {
    const classes = new Map();

    for (const assignment of teacher?.class_assignments || []) {
        if (!classes.has(assignment.class_id)) {
            classes.set(assignment.class_id, {
                class_id: assignment.class_id,
                class_name: assignment.class_name
            });
        }
    }

    return [...classes.values()];
};

// One entry per class + subject the teacher teaches.
// Needs class_subject_id on each class_assignments entry.
export const getAssignedSubjects = (teacher) =>
    (teacher?.class_assignments || [])
        .map((assignment) => ({
            class_subject_id: assignment.class_subject_id ?? assignment.id,
            class_id: assignment.class_id,
            class_name: assignment.class_name,
            subject_id: assignment.subject_id,
            subject_name: assignment.subject_name
        }))
        .filter((assignment) => assignment.class_subject_id);

// Academic period helpers (field names are read defensively).
export const getPeriodId = (period) =>
    period?.academic_period_id ?? period?.id;

export const getPeriodLabel = (period) => {
    if (!period) return "";

    const session =
        period.session ??
        period.academic_year ??
        period.academic_session ??
        "";

    const term = period.term ?? period.term_name ?? "";

    return (
        [term, session].filter(Boolean).join(" · ") ||
        period.academic_period_name ||
        period.period_name ||
        period.name ||
        ""
    );
};

export const isCurrentPeriod = (period) =>
    Boolean(period?.is_active ?? period?.is_current ?? period?.active);

// Turns the outcome of saveScoreRows into a message for the page.
export const describeSave = ({ saved, failed }) => {
    if (failed.length === 0) {
        return {
            type: "success",
            text:
                saved === 0
                    ? "No changes to save."
                    : `${saved} result(s) saved successfully.`
        };
    }

    const first = failed[0];

    return {
        type: "error",
        text: `${saved} saved, ${failed.length} failed. ${first.name}: ${first.message}`
    };
};


// ========================================
// AUTH
// ========================================

export const teacherLogin = async (email, password) => {
    const response = await api.post(
        "/teacher/login",
        { email, password },
        teacherConfig
    );

    return response.data.data.teacher;
};

export const teacherLogout = async () => {
    await api.post("/teacher/logout", {}, teacherConfig);
};

export const getTeacherProfile = async () => {
    const response = await api.get("/teacher/profile", teacherConfig);
    return response.data.data;
};

export const getTeacherPeriods = async () => {
    const response = await api.get("/teacher/academic/periods", teacherConfig);
    return response.data.data;
};


// ========================================
// STUDENTS
// ========================================

// Loads every page so classes with more than 100 students are complete.
export const getAllMyStudents = async () => {
    const students = [];
    let page = 1;
    let totalPages = 1;

    do {
        const response = await api.get("/my-class/students", {
            ...teacherConfig,
            params: { page, limit: 100 }
        });

        const data = response.data.data;

        students.push(...data.students);
        totalPages = data.totalPages || 1;
        page += 1;
    } while (page <= totalPages);

    return students;
};

export const getStudentAttendanceStats = async ({
    student_id,
    start_date,
    end_date
}) => {
    const response = await api.get(`/students/${student_id}/statistics`, {
        ...teacherConfig,
        params: { start_date, end_date }
    });

    return response.data.data;
};

export const getStudentAttendanceRecords = async ({
    student_id,
    start_date,
    end_date,
    page = 1,
    limit = 10
}) => {
    const response = await api.get(`/students/${student_id}/history`, {
        ...teacherConfig,
        params: { start_date, end_date, page, limit }
    });

    return response.data.data;
};


// ========================================
// ATTENDANCE
// ========================================

export const getClassAttendance = async ({ class_id, attendance_date }) => {
    const response = await api.get("/teacher/attendance/class", {
        ...teacherConfig,
        params: { class_id, attendance_date }
    });

    return response.data.data;
};

export const saveBulkAttendance = async ({ attendance_date, students }) => {
    const response = await api.post(
        "/teacher/mark-bulk-attendance",
        { attendance_date, students },
        teacherConfig
    );

    return response.data;
};


// ========================================
// RESULTS
// ========================================

export const getSubjectResults = async (classSubjectId, academicPeriodId) => {
    const response = await api.get(
        `/teacher/classes/subjects/${classSubjectId}/results/${academicPeriodId}`,
        teacherConfig
    );

    return response.data.data;
};

export const getMySubmissions = async () => {
    const response = await api.get(
        "/teacher/students/results/submissions",
        teacherConfig
    );

    return response.data.data;
};

// Resolves to { submission, results }.
export const getMySubmission = async (submissionId) => {
    const response = await api.get(
        `/teacher/students/results/submissions/${submissionId}`,
        teacherConfig
    );

    return response.data.data;
};

// Submissions awaiting admin review.
export const getMySubmittedSubmissions = async () => {
    const response = await api.get(
        "/teacher/students/results/submitted",
        teacherConfig
    );

    return response.data.data;
};

export const getMyRejectedSubmissions = async () => {
    const response = await api.get(
        "/teacher/students/results/rejected",
        teacherConfig
    );

    return response.data.data;
};

// Approved and published submissions.
export const getMyApprovedSubmissions = async () => {
    const response = await api.get(
        "/teacher/students/results/approved",
        teacherConfig
    );

    return response.data.data;
};

// Approved (and published) subject results for one of the teacher's classes.
export const getClassApprovedResults = async ({
    class_id,
    academic_period_id
}) => {
    const response = await api.get("/teacher/class/approved-results", {
        ...teacherConfig,
        params: { class_id, academic_period_id }
    });

    return response.data.data;
};

// Student-by-student overview of one class: every subject, scores, average,
// total and position. Includes the teacher's own subjects in every status.
export const getClassResultsOverview = async ({
    class_id,
    academic_period_id
}) => {
    const response = await api.get("/teacher/class/results-overview", {
        ...teacherConfig,
        params: { class_id, academic_period_id }
    });

    return response.data.data;
};

export const submitResults = async ({
    class_subject_id,
    academic_period_id
}) => {
    const response = await api.post(
        "/teacher/students/results/submit",
        { class_subject_id, academic_period_id },
        teacherConfig
    );

    return response.data;
};

// Sends a rejected report card back to the admin after the teacher has
// corrected their subject scores.
export const resubmitReportCard = async ({
    student_id,
    academic_period_id
}) => {
    const response = await api.post(
        "/teacher/students/report-card/resubmit",
        { student_id, academic_period_id },
        teacherConfig
    );

    return response.data;
};

// Saves rows one by one: an existing result is updated, a new one created.
export const saveScoreRows = async ({
    rows,
    class_subject_id,
    academic_period_id
}) => {
    const failed = [];
    let saved = 0;

    for (const row of rows) {
        const scores = {
            ca_score: Number(row.ca_score),
            exam_score: Number(row.exam_score)
        };

        try {
            if (row.result_id) {
                await api.put(
                    `/teacher/students/results/${row.result_id}`,
                    scores,
                    teacherConfig
                );
            } else {
                await api.post(
                    "/teacher/upload/student-result",
                    {
                        student_id: row.student_id,
                        class_subject_id,
                        academic_period_id,
                        ...scores
                    },
                    teacherConfig
                );
            }

            saved += 1;
        } catch (error) {
            failed.push({
                name: row.full_name,
                message: getApiMessage(error, "Could not save.")
            });
        }
    }

    return { saved, failed };
};