
import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    ArrowLeft,
    CalendarDays,
    GraduationCap,
    TrendingUp,
    Award,
    FileText,
    Hash,
    BookOpen,
    Percent,
    Medal,
    CheckCircle2,
    AlertCircle,
    Search,
    Clock,
    AlertTriangle
} from "lucide-react";

import {
    fetchStudentEndOfSessionSummary,
    clearStudentEndOfSessionSummary
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentEndOfSession.css";

// ======================================
// GET STUDENT INITIALS
// ======================================

const getInitials = (name) =>
    (name || "")
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?";

// ======================================
// MAIN COMPONENT
// ======================================

const StudentEndOfSession = () => {

    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // ======================================
    // LOCAL INPUT STATE
    // ======================================

    const [academicYear, setAcademicYear] = useState("2026/2027");

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        studentEndOfSessionSummary,
        endOfSessionLoading,
        endOfSessionError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // FETCH END-OF-SESSION SUMMARY
    // ======================================

    const fetchSessionSummary = (event) => {

        if (event) {
            event.preventDefault();
        }

        if (!academicYear.trim() || !id) {
            return;
        }

        dispatch(
            fetchStudentEndOfSessionSummary({
                studentId: id,
                academicYear: academicYear.trim()
            })
        );
    };

    // ======================================
    // LOAD INITIAL SESSION
    // ======================================

    useEffect(() => {

        if (!id) return;

        dispatch(
            fetchStudentEndOfSessionSummary({
                studentId: id,
                academicYear: "2026/2027"
            })
        );

        return () => {
            dispatch(clearStudentEndOfSessionSummary());
        };

    }, [dispatch, id]);

    // ======================================
    // SESSION DATA
    // ======================================

    const sessionData = studentEndOfSessionSummary;
    console.log("SESSION DATA FROM REDUX:", sessionData);

    const student = sessionData?.student;

    const subjects = sessionData?.subjects || [];

    const promotionHistory = sessionData?.promotion_history || [];

    const sessionComplete = sessionData?.session_complete === true;

    const overallAverage = sessionData?.overall_average;

    const completedSubjects = sessionData?.completed_subjects || 0;

    const incompleteSubjects = sessionData?.incomplete_subjects || 0;

    const totalSubjects = sessionData?.total_subjects || 0;

    // ======================================
    // CALCULATE COMPLETED TERMS
    // ======================================

    const totalCompletedTerms = subjects.reduce(
        (total, subject) => total + (subject.terms_completed || 0),
        0
    );

    const totalPossibleTerms = totalSubjects * 3;

    // ======================================
    // HELPER FUNCTIONS
    // ======================================

    const getGradeClass = (grade) => {

        if (grade === "A") return "grade-a";

        if (grade === "B") return "grade-b";

        if (grade === "C") return "grade-c";

        return "grade-other";
    };

    const formatScore = (score) => {

        if (score === null || score === undefined) {
            return "Pending";
        }

        const value = Number(score);

        return Number.isFinite(value)
            ? value.toFixed(2)
            : "—";
    };

    const getTermScore = (subject, term) => {

        const result = subject.term_results?.find(
            (item) => item.term === term
        );

        return formatScore(result?.total_score);
    };

    const getProgressWidth = (average) => {

        if (average === null || average === undefined) {
            return 0;
        }

        return Math.min(
            Math.max(Number(average) || 0, 0),
            100
        );
    };

    const terms = [
        "First Term",
        "Second Term",
        "Third Term"
    ];

    // ======================================
    // RENDER
    // ======================================

    return (

        <AdminLayout>

            <div className="eos-page">

                {/* ======================================
                    HEADER
                ====================================== */}

                <div className="eos-header">

                    <div>
                        <h2>End-of-Session Summary</h2>

                        <p>
                            Complete academic performance for the session.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="eos-back-btn"
                        onClick={() => navigate(`/admin/students/${id}`)}
                    >
                        <ArrowLeft size={17} />
                        Back to Student
                    </button>

                </div>

                {/* ======================================
                    ACADEMIC YEAR SELECTION
                ====================================== */}

                <form
                    className="eos-card eos-session-form"
                    onSubmit={fetchSessionSummary}
                >

                    <div className="eos-card-title">

                        <div className="eos-title-icon">
                            <CalendarDays size={19} />
                        </div>

                        <div>
                            <h3>Select Academic Session</h3>

                            <p>
                                Choose the session you want to view.
                            </p>
                        </div>

                    </div>

                    <div className="eos-session-controls">

                        <div className="eos-field">

                            <label htmlFor="academic_year">
                                Academic Year
                            </label>

                            <input
                                id="academic_year"
                                type="text"
                                value={academicYear}
                                onChange={(event) =>
                                    setAcademicYear(event.target.value)
                                }
                                placeholder="Example: 2026/2027"
                            />

                        </div>

                        <button
                            type="submit"
                            className="eos-primary-btn"
                            disabled={endOfSessionLoading}
                        >

                            <Search size={17} />

                            {endOfSessionLoading
                                ? "Loading..."
                                : "Load Session Summary"}

                        </button>

                    </div>

                </form>

                {/* ======================================
                    LOADING
                ====================================== */}

                {endOfSessionLoading && (

                    <div className="eos-state-card">

                        <div className="eos-spinner" />

                        <p>
                            Loading end-of-session results...
                        </p>

                    </div>

                )}

                {/* ======================================
                    ERROR
                ====================================== */}

                {!endOfSessionLoading && endOfSessionError && (

                    <div className="eos-error">

                        <AlertCircle size={20} />

                        <p>{endOfSessionError}</p>

                    </div>

                )}

                {/* ======================================
                    SESSION DATA
                ====================================== */}

                {!endOfSessionLoading &&
                    !endOfSessionError &&
                    sessionData && (

                    <>

                        {/* ======================================
                            STUDENT PROFILE
                        ====================================== */}

                        <section className="eos-profile-card">

                            <div className="eos-profile-banner" />

                            <div className="eos-profile-body">

                                <div className="eos-avatar">
                                    {getInitials(student?.full_name)}
                                </div>

                                <div className="eos-profile-heading">

                                    <h3>
                                        {student?.full_name || "—"}
                                    </h3>

                                    <span className="eos-badge">
                                        Session {sessionData.academic_year || "—"}
                                    </span>

                                </div>

                            </div>

                            <div className="eos-info-grid">

                                <div className="eos-info-item">

                                    <div className="eos-info-icon">
                                        <Hash size={18} />
                                    </div>

                                    <div className="eos-info-text">

                                        <div className="eos-label">
                                            Admission Number
                                        </div>

                                        <div className="eos-value">
                                            {student?.admission_number || "—"}
                                        </div>

                                    </div>

                                </div>

                                <div className="eos-info-item">

                                    <div className="eos-info-icon">
                                        <GraduationCap size={18} />
                                    </div>

                                    <div className="eos-info-text">

                                        <div className="eos-label">
                                            Class
                                        </div>

                                        <div className="eos-value">
                                            {student?.class_name || "—"}
                                        </div>

                                    </div>

                                </div>

                                <div className="eos-info-item">

                                    <div className="eos-info-icon">
                                        <CalendarDays size={18} />
                                    </div>

                                    <div className="eos-info-text">

                                        <div className="eos-label">
                                            Academic Session
                                        </div>

                                        <div className="eos-value">
                                            {sessionData.academic_year || "—"}
                                        </div>

                                    </div>

                                </div>

                            </div>

                        </section>

                        {/* ======================================
                            OVERALL SUMMARY
                        ====================================== */}

                        <div className="eos-summary-grid">

                            <div className="eos-summary-card">

                                <div className="eos-summary-icon green">
                                    <Percent size={21} />
                                </div>

                                <div>

                                    <p>Session Average</p>

                                    <h3>
                                        {sessionComplete
                                            ? `${formatScore(overallAverage)}%`
                                            : "Pending"}
                                    </h3>

                                </div>

                            </div>

                            <div className="eos-summary-card">

                                <div className="eos-summary-icon orange">
                                    <Medal size={21} />
                                </div>

                                <div>

                                    <p>Overall Grade</p>

                                    <h3>
                                        {sessionComplete
                                            ? sessionData.overall_grade || "—"
                                            : "Pending"}
                                    </h3>

                                </div>

                            </div>

                            <div className="eos-summary-card">

                                <div className="eos-summary-icon blue">
                                    <BookOpen size={21} />
                                </div>

                                <div>

                                    <p>Completed Subjects</p>

                                    <h3>
                                        {completedSubjects} / {totalSubjects}
                                    </h3>

                                </div>

                            </div>

                            <div className="eos-summary-card">

                                <div className="eos-summary-icon purple">
                                    {sessionComplete
                                        ? <CheckCircle2 size={21} />
                                        : <Clock size={21} />
                                    }
                                </div>

                                <div>

                                    <p>Terms Completed</p>

                                    <h3>
                                        {totalCompletedTerms} / {totalPossibleTerms}
                                    </h3>

                                </div>

                            </div>

                        </div>

                        {/* ======================================
                            SESSION COMPLETION NOTICE
                        ====================================== */}

                        {sessionComplete ? (

                            <div className="eos-completion-notice">

                                <CheckCircle2 size={20} />

                                <div>
                                    <strong>Session Results Complete</strong>

                                    <p>
                                        All subjects have published results
                                        for the three academic terms.
                                    </p>
                                </div>

                            </div>

                        ) : (

                            <div className="eos-pending-notice">

                                <AlertTriangle size={20} />

                                <div>
                                    <strong>Session Results Incomplete</strong>

                                    <p>
                                        {incompleteSubjects} subject(s) still
                                        have pending results. The overall
                                        session average and grade will be
                                        available when all subject results
                                        have been published.
                                    </p>
                                </div>

                            </div>

                        )}

                        {/* ======================================
                            ANNUAL SUBJECT PERFORMANCE
                        ====================================== */}

                        <section className="eos-card">

                            <div className="eos-card-title">

                                <div className="eos-title-icon">
                                    <TrendingUp size={19} />
                                </div>

                                <div>
                                    <h3>Annual Subject Performance</h3>

                                    <p>
                                        Scores for each term and the annual average.
                                    </p>
                                </div>

                            </div>

                            {subjects.length > 0 ? (

                                <div className="eos-table-wrap">

                                    <table className="eos-table">

                                        <thead>
                                            <tr>
                                                <th>Subject</th>
                                                <th>First Term</th>
                                                <th>Second Term</th>
                                                <th>Third Term</th>
                                                <th>Annual Average</th>
                                                <th>Grade</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {subjects.map((subject) => (

                                                <tr key={subject.subject_id}>

                                                    <td className="eos-cell-main">
                                                        {subject.subject_name}
                                                    </td>

                                                    {terms.map((term) => (

                                                        <td
                                                            key={term}
                                                            data-label={term}
                                                        >
                                                            {getTermScore(subject, term)}
                                                        </td>

                                                    ))}

                                                    <td
                                                        data-label="Annual Average"
                                                        className="eos-cell-strong"
                                                    >
                                                        {subject.is_complete
                                                            ? formatScore(subject.annual_average)
                                                            : "Pending"}
                                                    </td>

                                                    <td data-label="Grade">

                                                        <span
                                                            className={`eos-grade ${getGradeClass(subject.grade)}`}
                                                        >
                                                            {subject.is_complete
                                                                ? subject.grade || "—"
                                                                : "Pending"}
                                                        </span>

                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="eos-empty">
                                    No subject results available.
                                </div>

                            )}

                        </section>

                        {/* ======================================
                            SUBJECTS WITH PENDING RESULTS
                        ====================================== */}

                        {incompleteSubjects > 0 && (

                            <section className="eos-card">

                                <div className="eos-card-title">

                                    <div className="eos-title-icon">
                                        <AlertCircle size={19} />
                                    </div>

                                    <div>
                                        <h3>Subjects With Pending Results</h3>

                                        <p>
                                            These subjects still need published
                                            results before the session can be completed.
                                        </p>
                                    </div>

                                </div>

                                <div className="eos-pending-subjects">

                                    {subjects
                                        .filter((subject) => !subject.is_complete)
                                        .map((subject) => (

                                            <div
                                                className="eos-pending-subject"
                                                key={subject.subject_id}
                                            >

                                                <div>
                                                    <strong>
                                                        {subject.subject_name}
                                                    </strong>

                                                    <p>
                                                        Missing:{" "}
                                                        {subject.missing_terms?.join(", ") || "Pending results"}
                                                    </p>
                                                </div>

                                                <span className="eos-grade grade-other">
                                                    Pending
                                                </span>

                                            </div>

                                        ))}

                                </div>

                            </section>

                        )}

                        {/* ======================================
                            SUBJECT ANNUAL PROGRESS
                        ====================================== */}

                        {subjects.length > 0 && (

                            <section className="eos-card">

                                <div className="eos-card-title">

                                    <div className="eos-title-icon">
                                        <CalendarDays size={19} />
                                    </div>

                                    <div>
                                        <h3>Subject Annual Progress</h3>

                                        <p>
                                            Annual average for each subject.
                                        </p>
                                    </div>

                                </div>

                                <div className="eos-progress-list">

                                    {subjects.map((subject) => (

                                        <div
                                            className="eos-progress-item"
                                            key={subject.subject_id}
                                        >

                                            <div className="eos-progress-label">

                                                <span>
                                                    {subject.subject_name}
                                                </span>

                                                <strong>
                                                    {subject.is_complete
                                                        ? `${formatScore(subject.annual_average)}%`
                                                        : "Pending"}
                                                </strong>

                                            </div>

                                            <div className="eos-progress-track">

                                                <div
                                                    className="eos-progress-fill"
                                                    style={{
                                                        width: `${subject.is_complete
                                                            ? getProgressWidth(subject.annual_average)
                                                            : 0
                                                        }%`
                                                    }}
                                                />

                                            </div>

                                        </div>

                                    ))}

                                </div>

                            </section>

                        )}

                        {/* ======================================
                            PROMOTION HISTORY
                        ====================================== */}

                        <section className="eos-card">

                            <div className="eos-card-title">

                                <div className="eos-title-icon">
                                    <Award size={19} />
                                </div>

                                <div>
                                    <h3>Promotion History</h3>

                                    <p>
                                        Class movement recorded for this student.
                                    </p>
                                </div>

                            </div>

                            {promotionHistory.length > 0 ? (

                                <div className="eos-table-wrap">

                                    <table className="eos-table">

                                        <thead>
                                            <tr>
                                                <th>Academic Year</th>
                                                <th>Previous Class</th>
                                                <th>Next Class</th>
                                                <th>Status</th>
                                            </tr>
                                        </thead>

                                        <tbody>

                                            {promotionHistory.map((record, index) => (

                                                <tr key={record.id || index}>

                                                    <td className="eos-cell-main">
                                                        {record.academic_year || "—"}
                                                    </td>

                                                    <td data-label="Previous Class">
                                                        {record.previous_class || "—"}
                                                    </td>

                                                    <td data-label="Next Class">
                                                        {record.next_class || "—"}
                                                    </td>

                                                    <td data-label="Status">

                                                        <span className="eos-badge">
                                                            {record.status || "—"}
                                                        </span>

                                                    </td>

                                                </tr>

                                            ))}

                                        </tbody>

                                    </table>

                                </div>

                            ) : (

                                <div className="eos-empty">
                                    No promotion history is recorded for this student.
                                </div>

                            )}

                        </section>

                        {/* ======================================
                            ACADEMIC SUMMARY
                        ====================================== */}

                        <section className="eos-card">

                            <div className="eos-card-title">

                                <div className="eos-title-icon">
                                    <FileText size={19} />
                                </div>

                                <div>
                                    <h3>Academic Summary</h3>

                                    <p>
                                        Overview of the session result.
                                    </p>
                                </div>

                            </div>

                            {sessionComplete ? (

                                <p className="eos-remark">

                                    {student?.full_name} completed the academic
                                    session with an overall average of{" "}
                                    <strong>
                                        {formatScore(overallAverage)}%
                                    </strong>{" "}
                                    and an overall grade of{" "}
                                    <strong>
                                        {sessionData.overall_grade || "—"}
                                    </strong>.

                                </p>

                            ) : (

                                <p className="eos-remark">

                                    The academic session for{" "}
                                    <strong>
                                        {student?.full_name || "this student"}
                                    </strong>{" "}
                                    is not yet complete.{" "}
                                    {incompleteSubjects} subject(s) still have
                                    pending results. The final overall average
                                    and grade will be calculated after all
                                    three terms have published results.

                                </p>

                            )}

                            <p className="eos-note">

                                This summary is based on the published results
                                for all three academic terms.

                            </p>

                        </section>

                    </>

                )}

            </div>

        </AdminLayout>

    );

};

export default StudentEndOfSession;
