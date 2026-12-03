import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    Search,
    RefreshCw,
    FileCheck2,
    Clock3,
    CheckCircle2,
    XCircle,
    Users,
    Eye,
    Send,
    AlertCircle,
    X,
    ClipboardList,
    Trophy
} from "lucide-react";
import {
    publishStudentReportCard,
    rejectStudentReportCard
} from "../../services/admin/studentService";

import AdminLayout from "../../components/AdminLayout";

import {
    fetchAcademicPeriodsThunk,
    fetchAllClassesThunk,
    fetchResultSubmissionsThunk,
    fetchResultsForReviewThunk,
    rejectResultSubmissionThunk,
    publishResultSubmissionThunk,
    fetchClassSummaryThunk,
    publishClassResultsThunk,
    clearReviewSelection,
    clearReviewActionStatus,
    clearClassSummary,
    clearClassPublishStatus
} from "../../features/studentManagement/resultManagementSlice";

import "../../styles/resultReview.css";

const extraStyles = `
/* Extra styles for the Result Review class workflow and comments.
   Import after resultReview.css. */

.rr-status-not_started,
.rr-status-draft {
    background: #eef0f3;
    color: #4b5563;
}

.rr-source {
    display: inline-block;
    margin-left: 6px;
    padding: 2px 8px;
    border-radius: 999px;
    font-size: 11px;
    font-weight: 600;
    background: #eef2ff;
    color: #3730a3;
}

.rr-source-admin {
    background: #ecfdf5;
    color: #047857;
}

.rr-progress {
    font-variant-numeric: tabular-nums;
}

.rr-progress-incomplete {
    color: #b45309;
    font-weight: 600;
}

.rr-comment-box {
    display: flex;
    flex-direction: column;
    gap: 6px;
    padding: 0 24px 16px;
}

.rr-comment-box label {
    font-size: 13px;
    font-weight: 600;
}

.rr-comment-box textarea {
    width: 100%;
    box-sizing: border-box;
    padding: 10px 12px;
    border: 1px solid #d1d5db;
    border-radius: 8px;
    font: inherit;
    resize: vertical;
}

.rr-comment-box textarea:focus-visible {
    outline: 2px solid #2563eb;
    outline-offset: 1px;
}

.rr-comment-box small {
    color: #6b7280;
}

.rr-comment-text {
    margin: 0;
    white-space: pre-wrap;
}

.rr-hint {
    margin: 6px 0 12px;
    font-size: 13px;
    color: #6b7280;
}

.rr-hint-warning {
    color: #b45309;
}

.rr-class-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px 20px;
    margin: 12px 0 4px;
    font-size: 14px;
    color: #4b5563;
}

.rr-class-block {
    margin-top: 20px;
}

.rr-class-block h3 {
    margin: 0 0 8px;
    font-size: 15px;
}

.rr-class-results-table th,
.rr-class-results-table td {
    white-space: nowrap;
}

.rr-class-results-table small {
    color: #6b7280;
}

.rr-position {
    font-weight: 700;
}

.rr-blockers {
    margin: 6px 0 0;
    padding-left: 18px;
}

.rr-class-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    margin-top: 16px;
}

.rr-student-report-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
}
`;

// ========================================
// HELPERS
// ========================================

const getSubmissionId = (item) => item.submission_id ?? item.id;

const getPeriodId = (item) =>
    item.academic_period_id ??
    item.academicPeriodId ??
    item.period_id ??
    "";

const getClassName = (item) =>
    item.class_name ??
    item.className ??
    item.class?.class_name ??
    item.class?.name ??
    "Class not specified";

const getSubjectName = (item) =>
    item.subject_name ??
    item.subjectName ??
    item.subject?.subject_name ??
    item.subject?.name ??
    "Subject not specified";

const getTeacherName = (item) =>
    item.teacher_name ??
    item.teacherName ??
    item.teacher?.full_name ??
    "Admin uploaded";

const getPeriodLabel = (period) => {
    const year =
        period.academic_year ??
        period.academicYear ??
        period.year ??
        "";

    const term =
        period.term ??
        period.term_name ??
        period.termName ??
        "";

    return [year, term].filter(Boolean).join(" - ") ||
        period.name ||
        "Academic period";
};

const formatDate = (date) => {
    if (!date) return "Not available";

    const parsed = new Date(date);

    if (Number.isNaN(parsed.getTime())) return "Not available";

    return parsed.toLocaleDateString("en-NG", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const getStudentName = (student) =>
    student.full_name ??
    student.student_name ??
    student.name ??
    "Unnamed student";

const getScore = (value) =>
    value === null || value === undefined || value === ""
        ? "—"
        : Number(value);

const getTotal = (student) => {
    if (student.total_score !== undefined && student.total_score !== null) {
        return Number(student.total_score);
    }

    const ca = Number(student.ca_score || 0);
    const exam = Number(student.exam_score || 0);

    return ca + exam;
};

const statusLabel = (status) =>
    String(status || "submitted").replace("_", " ");

const ordinal = (number) => {
    const lastTwo = number % 100;

    if (lastTwo >= 11 && lastTwo <= 13) return `${number}th`;

    const suffix = { 1: "st", 2: "nd", 3: "rd" }[number % 10] || "th";

    return `${number}${suffix}`;
};

// ========================================
// PAGE
// ========================================

const ResultReview = () => {
    const dispatch = useDispatch();

    const {
        academicPeriods,
        classes,

        resultSubmissions,
        loadingSubmissions,
        submissionsError,

        reviewResults,
        loadingReviewResults,
        reviewResultsError,

        reviewingAction,
        reviewActionError,
        reviewActionSuccess,

        classSummary,
        loadingClassSummary,
        classSummaryError,
        publishingClass,
        classPublishError,
        classPublishSuccess
    } = useSelector((state) => state.resultManagement);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedPeriod, setSelectedPeriod] = useState("all");
    const [selectedClass, setSelectedClass] = useState("all");
    const [selectedStatus, setSelectedStatus] = useState("all");

    const [selectedSubmission, setSelectedSubmission] = useState(null);
    const [showReviewModal, setShowReviewModal] = useState(false);
    const [adminComment, setAdminComment] = useState("");
    const [publishingStudentId, setPublishingStudentId] = useState(null);
    const [studentPublishMessage, setStudentPublishMessage] = useState("");
    const [selectedReportStudent, setSelectedReportStudent] = useState(null);
    const [reportCardComment, setReportCardComment] = useState("");
    const [reportCardActionError, setReportCardActionError] = useState("");
    const [rejectingStudentId, setRejectingStudentId] = useState(null);

    // Class view needs one class and one period.
    const canLoadClass =
        /^\d+$/.test(selectedClass) && /^\d+$/.test(selectedPeriod);

    // ========================================
    // INITIAL DATA
    // ========================================

    useEffect(() => {
        dispatch(fetchAcademicPeriodsThunk());
        dispatch(fetchAllClassesThunk());
        dispatch(fetchResultSubmissionsThunk());
    }, [dispatch]);

    useEffect(() => {
        if (canLoadClass) {
            dispatch(
                fetchClassSummaryThunk({
                    classId: selectedClass,
                    academicPeriodId: selectedPeriod
                })
            );
        } else {
            dispatch(clearClassSummary());
        }
    }, [dispatch, canLoadClass, selectedClass, selectedPeriod]);

    // ========================================
    // REFRESH
    // ========================================

    const refreshClassSummary = () => {
        if (!canLoadClass) return;

        dispatch(
            fetchClassSummaryThunk({
                classId: selectedClass,
                academicPeriodId: selectedPeriod
            })
        );
    };

    const refreshLists = () => {
        dispatch(fetchResultSubmissionsThunk());
        refreshClassSummary();
    };

    const refreshPage = () => {
        dispatch(fetchAcademicPeriodsThunk());
        dispatch(fetchAllClassesThunk());
        refreshLists();
    };

    // ========================================
    // FILTER SUBMISSIONS
    // ========================================

    const filteredSubmissions = useMemo(() => {
        const search = searchTerm.toLowerCase();

        return resultSubmissions.filter((submission) => {
            const matchesSearch =
                getClassName(submission).toLowerCase().includes(search) ||
                getSubjectName(submission).toLowerCase().includes(search) ||
                getTeacherName(submission).toLowerCase().includes(search);

            const matchesPeriod =
                selectedPeriod === "all" ||
                String(getPeriodId(submission)) === selectedPeriod;

            const matchesClass =
                selectedClass === "all" ||
                String(
                    submission.class_id ??
                    submission.classId ??
                    submission.class?.id ??
                    ""
                ) === selectedClass ||
                getClassName(submission) === selectedClass;

            const status = String(submission.status || "submitted").toLowerCase();

            const matchesStatus =
                selectedStatus === "all" || status === selectedStatus;

            return (
                matchesSearch &&
                matchesPeriod &&
                matchesClass &&
                matchesStatus
            );
        });
    }, [
        resultSubmissions,
        searchTerm,
        selectedPeriod,
        selectedClass,
        selectedStatus
    ]);

    // ========================================
    // SUMMARY
    // ========================================

    const summary = useMemo(() => {
        const count = (status) =>
            resultSubmissions.filter((item) => item.status === status).length;

        return {
            total: resultSubmissions.length,
            submitted: count("submitted"),
            approved: count("approved")
        };
    }, [resultSubmissions]);

    // ========================================
    // OPEN / CLOSE REVIEW
    // ========================================

    const openReview = async (submission) => {
        setSelectedSubmission(submission);
        setShowReviewModal(true);
        setAdminComment("");

        dispatch(clearReviewSelection());

        await dispatch(
            fetchResultsForReviewThunk(getSubmissionId(submission))
        );
    };

    const closeReview = () => {
        setShowReviewModal(false);
        setSelectedSubmission(null);
        setAdminComment("");

        dispatch(clearReviewSelection());
        dispatch(clearReviewActionStatus());
    };

    // ========================================
    // REJECT (comment required)
    // ========================================

    const handleReject = async () => {
        const comment = adminComment.trim();

        if (!selectedSubmission || !comment) return;

        const confirmed = window.confirm(
            "Reject this submission and send it back to the teacher?"
        );

        if (!confirmed) return;

        const result = await dispatch(
            rejectResultSubmissionThunk({
                submissionId: getSubmissionId(selectedSubmission),
                admin_comment: comment
            })
        );

        if (rejectResultSubmissionThunk.fulfilled.match(result)) {
            setSelectedSubmission((previous) => ({
                ...previous,
                status: "rejected",
                admin_comment: comment
            }));

            setAdminComment("");
            refreshLists();
        }
    };

    // ========================================
    // PUBLISH ONE SUBJECT (comment optional)
    // ========================================

    const handlePublish = async () => {
        if (!selectedSubmission) return;

        const confirmed = window.confirm(
            "Publish this subject's results? Students will be able to see them on their report cards."
        );

        if (!confirmed) return;

        const comment = adminComment.trim();

        const result = await dispatch(
            publishResultSubmissionThunk({
                submissionId: getSubmissionId(selectedSubmission),
                admin_comment: comment || undefined
            })
        );

        if (publishResultSubmissionThunk.fulfilled.match(result)) {
            setSelectedSubmission((previous) => ({
                ...previous,
                status: "published",
                admin_comment: comment || previous.admin_comment || null
            }));

            setAdminComment("");
            refreshLists();
        }
    };

    // ========================================
    // PUBLISH WHOLE CLASS
    // ========================================

    const handlePublishClass = async () => {
        if (!classSummary || !canLoadClass) return;

        const confirmed = window.confirm(
            `Publish all approved subjects for ${classSummary.class?.class_name}? Report cards and class positions become visible to students.`
        );

        if (!confirmed) return;

        const result = await dispatch(
            publishClassResultsThunk({
                classId: selectedClass,
                academicPeriodId: selectedPeriod
            })
        );

        if (publishClassResultsThunk.fulfilled.match(result)) {
            refreshLists();
        }
    };

    const handlePublishStudent = async (student, adminComment = "") => {
        if (!canLoadClass || student.report_card_published) return;
        const confirmed = window.confirm(
            `Publish the report card for ${student.full_name}?`
        );
        if (!confirmed) return;

        setPublishingStudentId(student.student_id);
        setStudentPublishMessage("");
        try {
            await publishStudentReportCard(student.student_id, selectedPeriod, adminComment);
            setStudentPublishMessage(`${student.full_name}'s report card was published.`);
            await dispatch(fetchClassSummaryThunk({
                classId: selectedClass,
                academicPeriodId: selectedPeriod
            }));
            return true;
        } catch (error) {
            setStudentPublishMessage(
                error.response?.data?.message || error.message || "Could not publish this report card."
            );
            return false;
        } finally {
            setPublishingStudentId(null);
        }
    };

    const handleRejectStudentReport = async () => {
        if (!selectedReportStudent || !reportCardComment.trim()) return;
        setRejectingStudentId(selectedReportStudent.student_id);
        setReportCardActionError("");
        try {
            await rejectStudentReportCard(
                selectedReportStudent.student_id,
                selectedPeriod,
                reportCardComment.trim()
            );
            setStudentPublishMessage(`${selectedReportStudent.full_name}'s results were rejected.`);
            setSelectedReportStudent(null);
            setReportCardComment("");
            await dispatch(fetchClassSummaryThunk({
                classId: selectedClass,
                academicPeriodId: selectedPeriod
            }));
        } catch (error) {
            setReportCardActionError(
                error.response?.data?.message || error.message || "Could not reject these results."
            );
        } finally {
            setRejectingStudentId(null);
        }
    };

    // ========================================
    // MODAL TOTALS
    // ========================================

    const totalStudents = reviewResults.length;

    const completeScores = reviewResults.filter(
        (student) =>
            student.ca_score !== null &&
            student.ca_score !== undefined &&
            student.exam_score !== null &&
            student.exam_score !== undefined
    ).length;

    const allScoresPresent =
        totalStudents > 0 && completeScores === totalStudents;

    const selectedStatusValue = String(
        selectedSubmission?.status || "submitted"
    ).toLowerCase();

    const isAdminUpload = selectedSubmission?.source === "admin";

    const canReject =
        ["submitted", "approved"].includes(selectedStatusValue) &&
        adminComment.trim().length > 0 &&
        !reviewingAction;

    const canPublish =
        ["submitted", "approved"].includes(selectedStatusValue) &&
        allScoresPresent &&
        !reviewingAction &&
        !loadingReviewResults;

    const showCommentBox =
        selectedStatusValue === "submitted" ||
        selectedStatusValue === "approved";

    // ========================================
    // RENDER
    // ========================================

    return (
        <AdminLayout>
            <div className="result-review-page">
                <style>{extraStyles}</style>

                {/* PAGE HEADER */}

                <div className="rr-page-header">
                    <div>
                        <span className="rr-eyebrow">
                            ACADEMIC MANAGEMENT
                        </span>

                        <h1>Result Review & Publication</h1>

                        <p>
                            View each teacher submission, check every
                            student's score breakdown, add a comment, then
                            publish or reject the results.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="rr-refresh-button"
                        onClick={refreshPage}
                        disabled={loadingSubmissions}
                    >
                        <RefreshCw
                            size={17}
                            className={loadingSubmissions ? "rr-spin" : ""}
                        />
                        Refresh
                    </button>
                </div>

                {/* SUMMARY CARDS */}

                <div className="rr-summary-grid">

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-green">
                            <ClipboardList size={21} />
                        </div>

                        <div>
                            <span>Teacher submissions in queue</span>
                            <strong>{summary.total}</strong>
                        </div>
                    </div>

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-orange">
                            <Clock3 size={21} />
                        </div>

                        <div>
                            <span>Awaiting review</span>
                            <strong>{summary.submitted}</strong>
                        </div>
                    </div>

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-blue">
                            <CheckCircle2 size={21} />
                        </div>

                        <div>
                            <span>Approved, not published</span>
                            <strong>{summary.approved}</strong>
                        </div>
                    </div>

                </div>

                {/* INFORMATION */}

                <div className="rr-information">
                    <AlertCircle size={19} />

                    <p>
                        This queue shows teacher-submitted results awaiting
                        approval and approved results waiting to be published.
                        Admin-uploaded, rejected, and published results are not
                        shown here.
                    </p>
                </div>

                {/* SUBMISSIONS */}

                <section className="rr-panel">

                    <div className="rr-section-heading">
                        <div>
                            <h2>Result submissions</h2>
                            <p>
                                Teacher submissions waiting for admin approval
                                or publication.
                            </p>
                        </div>

                        <span className="rr-result-count">
                            {filteredSubmissions.length} submissions
                        </span>
                    </div>

                    <div className="rr-filters">

                        <div className="rr-search">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search class, subject or teacher..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>

                        <select
                            value={selectedPeriod}
                            onChange={(event) =>
                                setSelectedPeriod(event.target.value)
                            }
                        >
                            <option value="all">All academic periods</option>

                            {academicPeriods.map((period) => (
                                <option
                                    key={period.id ?? period.academic_period_id}
                                    value={String(
                                        period.id ?? period.academic_period_id
                                    )}
                                >
                                    {getPeriodLabel(period)}
                                </option>
                            ))}
                        </select>

                        <select
                            value={selectedClass}
                            onChange={(event) =>
                                setSelectedClass(event.target.value)
                            }
                        >
                            <option value="all">All classes</option>

                            {classes.map((schoolClass) => {
                                const id =
                                    schoolClass.id ??
                                    schoolClass.class_id;

                                const name =
                                    schoolClass.class_name ??
                                    schoolClass.name ??
                                    schoolClass.className ??
                                    "Unnamed class";

                                return (
                                    <option
                                        key={id ?? name}
                                        value={String(id ?? name)}
                                    >
                                        {name}
                                    </option>
                                );
                            })}
                        </select>

                        <select
                            value={selectedStatus}
                            onChange={(event) =>
                                setSelectedStatus(event.target.value)
                            }
                        >
                            <option value="all">All statuses</option>
                            <option value="submitted">Submitted</option>
                            <option value="approved">Approved</option>
                        </select>

                    </div>

                    {loadingSubmissions && resultSubmissions.length === 0 ? (
                        <div className="rr-empty-state">
                            <RefreshCw className="rr-spin" size={27} />
                            <p>Loading result submissions...</p>
                        </div>
                    ) : submissionsError ? (
                        <div className="rr-error-state">
                            <AlertCircle size={22} />
                            <p>{submissionsError}</p>

                            <button onClick={refreshPage}>
                                Try again
                            </button>
                        </div>
                    ) : filteredSubmissions.length === 0 ? (
                        <div className="rr-empty-state">
                            <FileCheck2 size={35} />
                            <h3>No submissions found</h3>
                            <p>
                                There are no submissions matching your filters.
                            </p>
                        </div>
                    ) : (
                        <div className="rr-table-wrapper">
                            <table className="rr-table">
                                <thead>
                                    <tr>
                                        <th>Class</th>
                                        <th>Subject</th>
                                        <th>Period</th>
                                        <th>Uploaded by</th>
                                        <th>Scores</th>
                                        <th>Date</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredSubmissions.map((submission) => {
                                        const status = String(
                                            submission.status || "submitted"
                                        ).toLowerCase();

                                        const incomplete =
                                            submission.total_students !== undefined &&
                                            submission.results_count <
                                                submission.total_students;

                                        return (
                                            <tr key={getSubmissionId(submission)}>
                                                <td>
                                                    <strong>
                                                        {getClassName(submission)}
                                                    </strong>
                                                </td>

                                                <td>
                                                    {getSubjectName(submission)}
                                                </td>

                                                <td>
                                                    {getPeriodLabel(submission)}
                                                </td>

                                                <td>
                                                    {getTeacherName(submission)}

                                                    {submission.source === "admin" && (
                                                        <span className="rr-source rr-source-admin">
                                                            Admin
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`rr-progress ${
                                                            incomplete
                                                                ? "rr-progress-incomplete"
                                                                : ""
                                                        }`}
                                                    >
                                                        {submission.results_count ?? "—"}
                                                        {" / "}
                                                        {submission.total_students ?? "—"}
                                                    </span>
                                                </td>

                                                <td>
                                                    {formatDate(
                                                        submission.submitted_at ??
                                                        submission.created_at
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`rr-status rr-status-${status}`}
                                                    >
                                                        {statusLabel(status)}
                                                    </span>
                                                </td>

                                                <td>
                                                    <button
                                                        type="button"
                                                        className="rr-review-button"
                                                        onClick={() =>
                                                            openReview(submission)
                                                        }
                                                    >
                                                        <Eye size={15} />
                                                        View
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* CLASS RESULTS */}

                <section className="rr-panel rr-class-workflow">
                    <div className="rr-section-heading">
                        <div>
                            <h2>Class results</h2>
                            <p>
                                Subject status, final scores and positions for
                                one class and term.
                            </p>
                        </div>

                        {classSummary && (
                            <span
                                className={`rr-status ${
                                    classSummary.all_published
                                        ? "rr-status-published"
                                        : classSummary.can_publish
                                            ? "rr-status-approved"
                                            : "rr-status-submitted"
                                }`}
                            >
                                {classSummary.all_published
                                    ? "Published"
                                    : classSummary.can_publish
                                        ? "Ready to publish"
                                        : "In progress"}
                            </span>
                        )}
                    </div>

                    {!canLoadClass ? (
                        <div className="rr-empty-state">
                            <Trophy size={32} />
                            <h3>Select a class and an academic period</h3>
                            <p>
                                Use the filters above to see how a class is
                                progressing and publish its results.
                            </p>
                        </div>
                    ) : loadingClassSummary && !classSummary ? (
                        <div className="rr-empty-state">
                            <RefreshCw className="rr-spin" size={25} />
                            <p>Loading class results...</p>
                        </div>
                    ) : classSummaryError ? (
                        <div className="rr-error-state">
                            <AlertCircle size={22} />
                            <p>{classSummaryError}</p>

                            <button onClick={refreshClassSummary}>
                                Try again
                            </button>
                        </div>
                    ) : classSummary && (
                        <>
                            <div className="rr-class-meta">
                                <span>
                                    <strong>
                                        {classSummary.class?.class_name}
                                    </strong>
                                </span>

                                <span>
                                    {getPeriodLabel(
                                        classSummary.academic_period || {}
                                    )}
                                </span>

                                <span>
                                    {classSummary.total_students} students
                                </span>

                                <span>
                                    {classSummary.total_subjects} subjects
                                </span>
                            </div>

                            {/* SUBJECT STATUS */}

                            <div className="rr-class-block">
                                <h3>Subjects</h3>

                                <div className="rr-table-wrapper">
                                    <table className="rr-table">
                                        <thead>
                                            <tr>
                                                <th>Subject</th>
                                                <th>Uploaded by</th>
                                                <th>Scores</th>
                                                <th>Status</th>
                                                <th>Review</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {classSummary.subjects.map((subject) => (
                                                <tr key={subject.class_subject_id}>
                                                    <td>
                                                        <strong>
                                                            {subject.subject_name}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {subject.source === "admin"
                                                            ? "Admin"
                                                            : subject.teacher_name ||
                                                              "—"}
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`rr-progress ${
                                                                subject.is_complete
                                                                    ? ""
                                                                    : "rr-progress-incomplete"
                                                            }`}
                                                        >
                                                            {subject.results_count}
                                                            {" / "}
                                                            {subject.total_students}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`rr-status rr-status-${subject.status}`}
                                                        >
                                                            {statusLabel(subject.status)}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {subject.submission_id &&
                                                        subject.source === "teacher" &&
                                                        ["submitted", "approved"].includes(subject.status) ? (
                                                            <button
                                                                type="button"
                                                                className="rr-review-button"
                                                                onClick={() => openReview({
                                                                    ...subject,
                                                                    academic_period_id: selectedPeriod,
                                                                    academic_year: classSummary.academic_period?.academic_year,
                                                                    term: classSummary.academic_period?.term,
                                                                    class_id: selectedClass,
                                                                    class_name: classSummary.class?.class_name
                                                                })}
                                                            >
                                                                <Eye size={15} />
                                                                View
                                                            </button>
                                                        ) : (
                                                            <span className="rr-hint">
                                                                {subject.source === "teacher" ? "No action available" : "—"}
                                                            </span>
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* FINAL RESULTS */}

                            <div className="rr-class-block">
                                <h3>Final results</h3>

                                <p className="rr-hint">
                                    Positions are calculated from all uploaded
                                    scores. Students are ranked once they have
                                    a score in every subject. Report cards show
                                    a position after the subjects are
                                    published.
                                </p>

                                <div className="rr-table-wrapper">
                                    <table className="rr-table rr-class-results-table">
                                        <thead>
                                            <tr>
                                                <th>Student</th>

                                                {classSummary.subjects.map((subject) => (
                                                    <th key={subject.subject_id}>
                                                        {subject.subject_name}
                                                    </th>
                                                ))}

                                                <th>Total</th>
                                                <th>Average</th>
                                                <th>Position</th>
                                                <th>Report card</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {classSummary.students.map((student) => (
                                                <tr key={student.student_id}>
                                                    <td>
                                                        <strong>
                                                            {student.full_name}
                                                        </strong>
                                                        <br />
                                                        <small>
                                                            {student.admission_number || ""}
                                                        </small>
                                                    </td>

                                                    {classSummary.subjects.map((subject) => (
                                                        <td key={subject.subject_id}>
                                                            {getScore(
                                                                student.scores[
                                                                    subject.subject_id
                                                                ]
                                                            )}
                                                        </td>
                                                    ))}

                                                    <td>
                                                        {student.subjects_completed > 0
                                                            ? student.total_obtained
                                                            : "—"}
                                                    </td>

                                                    <td>
                                                        {student.average ?? "—"}
                                                    </td>

                                                    <td>
                                                        {student.position ? (
                                                            <span className="rr-position">
                                                                {ordinal(student.position)}
                                                            </span>
                                                        ) : (
                                                            "—"
                                                        )}
                                                    </td>
                                                    <td>
                                                        <div className="rr-student-report-actions">
                                                            {student.report_card_published ? (
                                                                <span className="rr-status rr-status-published">Published</span>
                                                            ) : student.report_card_rejected ? (
                                                                <span className="rr-status rr-status-rejected">Rejected</span>
                                                            ) : null}
                                                            <button
                                                                type="button"
                                                                className="rr-review-button"
                                                                onClick={() => {
                                                                    setSelectedReportStudent(student);
                                                                    setReportCardComment(student.report_card_admin_comment || "");
                                                                    setReportCardActionError("");
                                                                }}
                                                                disabled={student.subjects_completed === 0}
                                                            >
                                                                <Eye size={15} />
                                                                View
                                                            </button>
                                                            {!student.report_card_published && (
                                                                <button
                                                                    type="button"
                                                                    className="rr-secondary-button"
                                                                    onClick={() => handlePublishStudent(student)}
                                                                    disabled={publishingStudentId !== null || student.subjects_completed !== classSummary.total_subjects || classSummary.total_subjects === 0 || !classSummary.subjects.every((subject) => ["approved", "published"].includes(subject.status))}
                                                                >
                                                                    {publishingStudentId === student.student_id ? "Publishing..." : "Publish report card"}
                                                                </button>
                                                            )}
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>

                            {/* CLASS ACTIONS */}

                            {studentPublishMessage && (
                                <div className="rr-workflow-notice" role="status">
                                    {studentPublishMessage}
                                </div>
                            )}

                            {classPublishError && (
                                <div className="rr-modal-error">
                                    <AlertCircle size={17} />
                                    {classPublishError}
                                </div>
                            )}

                            {classPublishSuccess && (
                                <div className="rr-modal-success">
                                    <CheckCircle2 size={17} />
                                    Class results published.
                                </div>
                            )}

                            {!classSummary.all_published &&
                                !classSummary.can_publish &&
                                classSummary.blockers.length > 0 && (
                                    <div className="rr-workflow-notice">
                                        <AlertCircle size={20} />

                                        <div>
                                            <strong>
                                                Not ready to publish the class
                                            </strong>

                                            <ul className="rr-blockers">
                                                {classSummary.blockers.map((blocker) => (
                                                    <li key={blocker}>{blocker}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    </div>
                                )}

                            <div className="rr-class-actions">
                                <button
                                    type="button"
                                    className="rr-primary-button"
                                    onClick={handlePublishClass}
                                    disabled={
                                        !classSummary.can_publish ||
                                        publishingClass
                                    }
                                >
                                    <Send size={16} />
                                    {publishingClass
                                        ? "Publishing..."
                                        : "Publish class results"}
                                </button>

                                {classPublishSuccess && (
                                    <button
                                        type="button"
                                        className="rr-secondary-button"
                                        onClick={() =>
                                            dispatch(clearClassPublishStatus())
                                        }
                                    >
                                        Dismiss
                                    </button>
                                )}
                            </div>
                        </>
                    )}
                </section>

                {selectedReportStudent && classSummary && (
                    <div className="rr-modal-overlay" onMouseDown={(event) => {
                        if (event.target === event.currentTarget) setSelectedReportStudent(null);
                    }}>
                        <div className="rr-modal" role="dialog" aria-modal="true" aria-labelledby="rr-student-review-title">
                            <div className="rr-modal-header">
                                <div>
                                    <span className="rr-eyebrow">STUDENT RESULT REVIEW</span>
                                    <h2 id="rr-student-review-title">{selectedReportStudent.full_name}</h2>
                                    <p>{selectedReportStudent.admission_number} · {classSummary.class?.class_name} · {getPeriodLabel(classSummary.academic_period || {})}</p>
                                </div>
                                <button type="button" className="rr-close-button" onClick={() => setSelectedReportStudent(null)} aria-label="Close student review"><X size={21} /></button>
                            </div>

                            <div className="rr-modal-body">
                                <h3>Subject score breakdown</h3>
                                <div className="rr-table-wrapper">
                                    <table className="rr-table">
                                        <thead><tr><th>Subject</th><th>CA / 40</th><th>Exam / 60</th><th>Total / 100</th></tr></thead>
                                        <tbody>
                                            {classSummary.subjects.map((subject) => {
                                                const score = selectedReportStudent.score_details?.[subject.subject_id];
                                                return (
                                                    <tr key={subject.class_subject_id}>
                                                        <td>{subject.subject_name}</td>
                                                        <td>{getScore(score?.ca_score)}</td>
                                                        <td>{getScore(score?.exam_score)}</td>
                                                        <td>{getScore(score?.total_score)}</td>
                                                    </tr>
                                                );
                                            })}
                                        </tbody>
                                    </table>
                                </div>
                                {reportCardActionError && <div className="rr-modal-error"><AlertCircle size={17} />{reportCardActionError}</div>}
                                {selectedReportStudent.report_card_published ? (
                                    selectedReportStudent.report_card_admin_comment && (
                                        <div className="rr-comment-box" style={{ padding: "16px 0 0" }}>
                                            <label>Admin comment</label>
                                            <p className="rr-comment-text">{selectedReportStudent.report_card_admin_comment}</p>
                                        </div>
                                    )
                                ) : (
                                    <div className="rr-comment-box" style={{ padding: "16px 0 0" }}>
                                        <label htmlFor="rr-student-admin-comment">Admin comment (required to reject, optional when publishing)</label>
                                        <textarea id="rr-student-admin-comment" value={reportCardComment} onChange={(event) => setReportCardComment(event.target.value)} placeholder="Add feedback for this student's results..." rows={3} />
                                    </div>
                                )}
                            </div>

                            <div className="rr-modal-footer">
                                <button type="button" className="rr-secondary-button" onClick={() => setSelectedReportStudent(null)}>Close</button>
                                {!selectedReportStudent.report_card_published && (
                                    <>
                                        <button
                                            type="button"
                                            className="rr-danger-button"
                                            onClick={handleRejectStudentReport}
                                        disabled={!reportCardComment.trim() || rejectingStudentId !== null}
                                        >
                                            <XCircle size={16} />{rejectingStudentId === selectedReportStudent.student_id ? "Rejecting..." : "Reject results"}
                                        </button>
                                        <button
                                            type="button"
                                            className="rr-primary-button"
                                            onClick={async () => {
                                                const published = await handlePublishStudent(selectedReportStudent, reportCardComment.trim());
                                                if (published) setSelectedReportStudent(null);
                                            }}
                                            disabled={publishingStudentId !== null || selectedReportStudent.subjects_completed !== classSummary.total_subjects || classSummary.total_subjects === 0 || !classSummary.subjects.every((subject) => ["approved", "published"].includes(subject.status))}
                                        >
                                            <Send size={16} />{publishingStudentId === selectedReportStudent.student_id ? "Publishing..." : "Publish report card"}
                                        </button>
                                    </>
                                )}
                                {selectedReportStudent.report_card_published && <span className="rr-published-message"><CheckCircle2 size={17} />This report card is published.</span>}
                            </div>
                        </div>
                    </div>
                )}

                {/* REVIEW MODAL */}

                {showReviewModal && selectedSubmission && (
                    <div
                        className="rr-modal-overlay"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closeReview();
                            }
                        }}
                    >
                        <div
                            className="rr-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="rr-modal-title"
                        >

                            <div className="rr-modal-header">
                                <div>
                                    <span className="rr-eyebrow">
                                        RESULT OVERVIEW
                                    </span>

                                    <h2 id="rr-modal-title">
                                        {getSubjectName(selectedSubmission)}
                                    </h2>

                                    <p>
                                        {getClassName(selectedSubmission)}
                                        {" · "}
                                        {getPeriodLabel(selectedSubmission)}
                                        {" · "}
                                        {getTeacherName(selectedSubmission)}
                                    </p>
                                </div>

                                <button
                                    type="button"
                                    className="rr-close-button"
                                    onClick={closeReview}
                                    aria-label="Close review"
                                >
                                    <X size={21} />
                                </button>
                            </div>

                            {/* REVIEW SUMMARY */}

                            <div className="rr-review-summary">
                                <div>
                                    <span>Total students</span>
                                    <strong>{totalStudents}</strong>
                                </div>

                                <div>
                                    <span>Scores available</span>
                                    <strong>{completeScores}</strong>
                                </div>

                                <div>
                                    <span>Date</span>
                                    <strong>
                                        {formatDate(
                                            selectedSubmission.submitted_at ??
                                            selectedSubmission.created_at
                                        )}
                                    </strong>
                                </div>
                            </div>

                            {/* ACTION MESSAGE */}

                            {reviewActionError && (
                                <div className="rr-modal-error">
                                    <AlertCircle size={17} />
                                    {reviewActionError}
                                </div>
                            )}

                            {reviewActionSuccess && (
                                <div className="rr-modal-success">
                                    <CheckCircle2 size={17} />
                                    Action completed successfully.
                                </div>
                            )}

                            {/* STUDENT RESULTS */}

                            <div className="rr-modal-body">

                                <div className="rr-score-heading">
                                    <div>
                                        <h3>Student scores</h3>
                                        <p>
                                            CA is marked over 40 and examination
                                            over 60.
                                        </p>
                                    </div>
                                </div>

                                {loadingReviewResults ? (
                                    <div className="rr-empty-state">
                                        <RefreshCw
                                            size={25}
                                            className="rr-spin"
                                        />
                                        <p>Loading student scores...</p>
                                    </div>
                                ) : reviewResultsError ? (
                                    <div className="rr-error-state">
                                        <AlertCircle size={20} />
                                        <p>{reviewResultsError}</p>
                                    </div>
                                ) : reviewResults.length === 0 ? (
                                    <div className="rr-empty-state">
                                        <Users size={30} />
                                        <p>No student records were returned.</p>
                                    </div>
                                ) : (
                                    <div className="rr-table-wrapper rr-score-table-wrapper">
                                        <table className="rr-table rr-score-table">
                                            <thead>
                                                <tr>
                                                    <th>Admission number</th>
                                                    <th>Student</th>
                                                    <th>CA / 40</th>
                                                    <th>Exam / 60</th>
                                                    <th>Total / 100</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {reviewResults.map((student) => (
                                                    <tr key={student.student_id ?? student.id}>
                                                        <td>
                                                            {student.admission_number || "—"}
                                                        </td>

                                                        <td>
                                                            <strong>
                                                                {getStudentName(student)}
                                                            </strong>
                                                        </td>

                                                        <td>
                                                            {getScore(student.ca_score)}
                                                        </td>

                                                        <td>
                                                            {getScore(student.exam_score)}
                                                        </td>

                                                        <td>
                                                            <strong>
                                                                {student.ca_score === null ||
                                                                student.exam_score === null
                                                                    ? "—"
                                                                    : getTotal(student)}
                                                            </strong>
                                                        </td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </table>
                                    </div>
                                )}

                                {!loadingReviewResults &&
                                    reviewResults.length > 0 &&
                                    !allScoresPresent && (
                                        <p className="rr-hint rr-hint-warning">
                                            {totalStudents - completeScores} student(s)
                                            still have no score for this subject.
                                            {isAdminUpload
                                                ? " Upload the missing scores before publishing."
                                                : ""}
                                        </p>
                                    )}

                            </div>

                            {/* COMMENT */}

                            {showCommentBox && (
                                <div className="rr-comment-box">
                                    <label htmlFor="rr-admin-comment">
                                        {selectedStatusValue === "submitted" || selectedStatusValue === "approved"
                                            ? "Admin comment (required to reject, optional when publishing)"
                                            : "Admin comment (optional)"}
                                    </label>

                                    <textarea
                                        id="rr-admin-comment"
                                        value={adminComment}
                                        onChange={(event) =>
                                            setAdminComment(event.target.value)
                                        }
                                        placeholder={
                                            ["submitted", "approved"].includes(selectedStatusValue)
                                                ? "Add a note on these results, or explain what the teacher must correct..."
                                                : "Add a note to publish with these results..."
                                        }
                                        rows={3}
                                    />

                                    {selectedSubmission.admin_comment && (
                                        <small>
                                            Current comment:{" "}
                                            {selectedSubmission.admin_comment}
                                        </small>
                                    )}
                                </div>
                            )}

                            {!showCommentBox && selectedSubmission.admin_comment && (
                                <div className="rr-comment-box">
                                    <label>Admin comment</label>
                                    <p className="rr-comment-text">
                                        {selectedSubmission.admin_comment}
                                    </p>
                                </div>
                            )}

                            {/* MODAL FOOTER */}

                            <div className="rr-modal-footer">

                                <button
                                    type="button"
                                    className="rr-secondary-button"
                                    onClick={closeReview}
                                >
                                    Close
                                </button>

                                {["submitted", "approved"].includes(selectedStatusValue) && (
                                    <button
                                        type="button"
                                        className="rr-danger-button"
                                        onClick={handleReject}
                                        disabled={!canReject}
                                    >
                                        <XCircle size={16} />
                                        Reject
                                    </button>
                                )}

                                {["submitted", "approved"].includes(selectedStatusValue) && (
                                    <button
                                        type="button"
                                        className="rr-primary-button"
                                        onClick={handlePublish}
                                        disabled={!canPublish}
                                    >
                                        <Send size={16} />
                                        {reviewingAction
                                            ? "Publishing..."
                                            : "Publish results"}
                                    </button>
                                )}

                                {selectedStatusValue === "published" && (
                                    <span className="rr-published-message">
                                        <CheckCircle2 size={17} />
                                        This submission is published.
                                    </span>
                                )}

                                {selectedStatusValue === "rejected" && (
                                    <span className="rr-rejected-message">
                                        This submission has been rejected.
                                    </span>
                                )}

                            </div>
                        </div>
                    </div>
                )}

            </div>
        </AdminLayout>
    );
};

export default ResultReview;
