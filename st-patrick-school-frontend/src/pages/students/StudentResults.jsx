import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    GraduationCap,
    CalendarDays,
    Award,
    ClipboardList,
    Trophy,
    Medal
} from "lucide-react";

import {
    fetchMyReportCardThunk,
    fetchPortalPeriodsThunk
} from "../../features/students/studentPortalSlice";

import "../../styles/studentResults.css";
import "../../styles/studentPortal.css";

const RING_RADIUS = 52;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const TERM_ORDER = ["First Term", "Second Term", "Third Term"];

const sortTerms = (periods) =>
    [...periods].sort(
        (a, b) => TERM_ORDER.indexOf(a.term) - TERM_ORDER.indexOf(b.term)
    );

const getPerformance = (score) => {
    if (score >= 70) return "Excellent";
    if (score >= 60) return "Very Good";
    if (score >= 50) return "Good";
    if (score >= 45) return "Fair";
    if (score >= 40) return "Needs Improvement";
    return "Poor";
};


function StudentResults() {
    const dispatch = useDispatch();

    const {
        student,
        periods,
        periodsStatus,
        periodsError,
        reportCard,
        reportCardStatus,
        reportCardError
    } = useSelector((state) => state.studentPortal);

    // What the student picked. Until they pick something, the default
    // period below is derived during render, so no effect has to copy
    // it into state.
    const [pickedSession, setPickedSession] = useState("");
    const [pickedTerm, setPickedTerm] = useState("");


    // ========================================
    // LOAD PERIODS, THEN PICK A DEFAULT
    // ========================================

    useEffect(() => {
        if (periodsStatus === "idle") {
            dispatch(fetchPortalPeriodsThunk());
        }
    }, [dispatch, periodsStatus]);

    // Prefer the active period, otherwise the newest one.
    const defaultPeriod = useMemo(() => {
        if (periods.length === 0) return null;

        return (
            periods.find((period) => period.is_active) ||
            periods.reduce((latest, period) =>
                period.id > latest.id ? period : latest
            )
        );
    }, [periods]);

    const selectedSession = pickedSession || defaultPeriod?.academic_year || "";

    const sessions = useMemo(
        () =>
            [...new Set(periods.map((period) => period.academic_year))]
                .sort()
                .reverse(),
        [periods]
    );

    const terms = useMemo(
        () =>
            sortTerms(
                periods.filter((period) => period.academic_year === selectedSession)
            ),
        [periods, selectedSession]
    );

    const fallbackTerm =
        defaultPeriod && defaultPeriod.academic_year === selectedSession
            ? defaultPeriod.term
            : terms[0]?.term;

    const selectedTerm = terms.some((period) => period.term === pickedTerm)
        ? pickedTerm
        : fallbackTerm || "";

    const selectedPeriod = periods.find(
        (period) =>
            period.academic_year === selectedSession &&
            period.term === selectedTerm
    );

    const selectedPeriodId = selectedPeriod?.id;


    // ========================================
    // LOAD THE REPORT CARD FOR THE SELECTED PERIOD
    // ========================================

    useEffect(() => {
        if (selectedPeriodId) {
            dispatch(fetchMyReportCardThunk(selectedPeriodId));
        }
    }, [dispatch, selectedPeriodId]);

    const handleSessionChange = (event) => {
        const session = event.target.value;
        const firstTerm = sortTerms(
            periods.filter((period) => period.academic_year === session)
        )[0];

        setPickedSession(session);
        setPickedTerm(firstTerm ? firstTerm.term : "");
    };


    // ========================================
    // DERIVED RESULT VALUES
    // ========================================

    const summary = reportCard?.summary;

    const results = useMemo(
        () =>
            (reportCard?.subjects ?? []).map((subject, index) => ({
                id: subject.id ?? index,
                subject: subject.subject_name,
                ca: Number(subject.ca_score),
                exam: Number(subject.exam_score),
                total: Number(subject.total_score),
                grade: subject.grade || "-"
            })),
        [reportCard]
    );

    const averageValue = Number(summary?.average_score ?? 0);
    const average = averageValue.toFixed(1);
    const totalMarks = Number(summary?.total_obtained ?? 0);

    const topResult = results.length > 0
        ? results.reduce((best, result) =>
            result.total > best.total ? result : best
        )
        : null;

    const ringOffset =
        RING_CIRCUMFERENCE * (1 - Math.min(averageValue, 100) / 100);

    const initials = (student?.full_name || "")
        .split(" ")
        .map((part) => part[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

    const hasResults = reportCardStatus === "ready" && results.length > 0;

    const retry = () => {
        if (selectedPeriodId) {
            dispatch(fetchMyReportCardThunk(selectedPeriodId));
        }
    };

    if (!student) return null;

    return (
        <div className="student-results-page">

            {/* Page heading */}
            <header className="student-results-header">
                <div>
                    <h2>My Results</h2>
                    <p>View your academic performance and examination results.</p>
                </div>

                <div className="student-results-header-icon" aria-hidden="true">
                    <GraduationCap size={28} />
                </div>
            </header>

            {/* Student profile and period selection */}
            <div className="student-results-top">

                <section
                    className="student-results-information"
                    aria-label="Student information"
                >
                    <div className="student-results-avatar" aria-hidden="true">
                        {initials}
                    </div>

                    <div className="student-results-student">
                        <h3>{student.full_name}</h3>

                        <dl className="student-results-info-list">
                            <div>
                                <dt>Admission No.</dt>
                                <dd>{student.admission_number}</dd>
                            </div>

                            <div>
                                <dt>Class</dt>
                                <dd>{student.class_name}</dd>
                            </div>
                        </dl>
                    </div>
                </section>

                <section
                    className="student-results-filters"
                    aria-label="Academic period"
                >
                    <div className="student-results-filter-heading">
                        <CalendarDays size={18} />
                        <h3>Academic period</h3>
                    </div>

                    <div className="student-results-filter-fields">
                        <div>
                            <label htmlFor="student-session">Session</label>

                            <select
                                id="student-session"
                                value={selectedSession}
                                onChange={handleSessionChange}
                                disabled={sessions.length === 0}
                            >
                                {sessions.length === 0 && (
                                    <option value="">
                                        {periodsStatus === "loading"
                                            ? "Loading..."
                                            : "No sessions"}
                                    </option>
                                )}

                                {sessions.map((session) => (
                                    <option key={session} value={session}>
                                        {session}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div>
                            <label htmlFor="student-term">Term</label>

                            <select
                                id="student-term"
                                value={selectedTerm}
                                onChange={(event) =>
                                    setPickedTerm(event.target.value)
                                }
                                disabled={terms.length === 0}
                            >
                                {terms.map((period) => (
                                    <option key={period.id} value={period.term}>
                                        {period.term}
                                    </option>
                                ))}
                            </select>
                        </div>
                    </div>
                </section>

            </div>

            {/* Loading, empty and error states */}
            {periodsStatus === "error" && (
                <div className="student-portal-state error" role="alert">
                    <p>{periodsError}</p>
                    <button
                        type="button"
                        onClick={() => dispatch(fetchPortalPeriodsThunk())}
                    >
                        Try again
                    </button>
                </div>
            )}

            {(periodsStatus === "loading" || reportCardStatus === "loading") && (
                <div className="student-portal-state" role="status">
                    <p>Loading results...</p>
                </div>
            )}

            {reportCardStatus === "error" && (
                <div className="student-portal-state error" role="alert">
                    <p>{reportCardError}</p>
                    <button type="button" onClick={retry}>
                        Try again
                    </button>
                </div>
            )}

            {(reportCardStatus === "empty" ||
                (periodsStatus === "ready" && periods.length === 0)) && (
                <div className="student-portal-state">
                    <p className="student-results-empty">
                        No results have been published for this term yet.
                    </p>
                </div>
            )}

            {hasResults && (
                <>
                    {/* Performance overview */}
                    <section
                        className="student-results-overview"
                        aria-label="Performance summary"
                    >

                        <div className="student-results-average-card">
                            <div
                                className="student-results-ring"
                                role="img"
                                aria-label={`Average score ${average} percent`}
                            >
                                <svg viewBox="0 0 120 120">
                                    <circle
                                        className="student-results-ring-track"
                                        cx="60"
                                        cy="60"
                                        r={RING_RADIUS}
                                    />
                                    <circle
                                        className="student-results-ring-progress"
                                        cx="60"
                                        cy="60"
                                        r={RING_RADIUS}
                                        style={{
                                            "--ring-circ": RING_CIRCUMFERENCE,
                                            "--ring-offset": ringOffset
                                        }}
                                    />
                                </svg>

                                <strong>{average}%</strong>
                            </div>

                            <div className="student-results-average-text">
                                <p>Average score</p>
                                <h3>{getPerformance(averageValue)}</h3>
                                <span>
                                    {selectedSession}, {selectedTerm}
                                </span>
                            </div>
                        </div>

                        <div className="student-results-stats">

                            <div className="student-results-summary-card">
                                <div className="student-results-summary-icon">
                                    <ClipboardList size={20} />
                                </div>

                                <div>
                                    <p>Subjects</p>
                                    <h3>{summary.total_subjects}</h3>
                                </div>
                            </div>

                            <div className="student-results-summary-card">
                                <div className="student-results-summary-icon">
                                    <Award size={20} />
                                </div>

                                <div>
                                    <p>Total marks</p>
                                    <h3>{totalMarks}</h3>
                                </div>
                            </div>

                            <div className="student-results-summary-card">
                                <div className="student-results-summary-icon">
                                    <Medal size={20} />
                                </div>

                                <div>
                                    <p>Class position</p>
                                    <h3>
                                        {summary.class_position
                                            ? `${summary.class_position}`
                                            : "-"}
                                        {summary.class_position && (
                                            <small> of {summary.total_students}</small>
                                        )}
                                    </h3>
                                </div>
                            </div>

                            <div className="student-results-summary-card student-results-summary-wide">
                                <div className="student-results-summary-icon">
                                    <Trophy size={20} />
                                </div>

                                <div>
                                    <p>Best subject</p>
                                    <h3>
                                        {topResult ? topResult.subject : "-"}
                                        {topResult && (
                                            <small> {topResult.total}</small>
                                        )}
                                    </h3>
                                </div>
                            </div>

                        </div>

                    </section>

                    {/* Results table */}
                    <section className="student-results-table-section">

                        <div className="student-results-table-heading">
                            <div>
                                <h3>Academic results</h3>
                                <p>
                                    {selectedSession} - {selectedTerm}
                                </p>
                            </div>

                            <span className="student-results-published">
                                Published
                            </span>
                        </div>

                        <div className="student-results-table-wrapper">

                            <table className="student-results-table">

                                <thead>
                                    <tr>
                                        <th>S/N</th>
                                        <th>Subject</th>
                                        <th>CA</th>
                                        <th>Examination</th>
                                        <th>Total</th>
                                        <th>Grade</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {results.map((result, index) => {
                                        const grade = String(result.grade).toLowerCase();

                                        return (
                                            <tr key={result.id}>
                                                <td data-label="S/N">{index + 1}</td>

                                                <td data-label="Subject">
                                                    <span className="student-results-subject">
                                                        {result.subject}
                                                    </span>
                                                </td>

                                                <td data-label="CA">{result.ca}</td>

                                                <td data-label="Examination">
                                                    {result.exam}
                                                </td>

                                                <td data-label="Total">
                                                    <div className="student-results-total">
                                                        <strong>{result.total}</strong>

                                                        <span
                                                            className={`student-results-bar bar-${grade}`}
                                                            aria-hidden="true"
                                                        >
                                                            <i
                                                                style={{
                                                                    width: `${Math.min(result.total, 100)}%`
                                                                }}
                                                            />
                                                        </span>
                                                    </div>
                                                </td>

                                                <td data-label="Grade">
                                                    <span
                                                        className={`student-result-grade grade-${grade}`}
                                                    >
                                                        {result.grade}
                                                    </span>
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>

                            </table>

                        </div>

                        {/* Overall performance */}
                        <div className="student-results-performance">

                            <div>
                                <span>Overall average</span>
                                <strong>{average}%</strong>
                            </div>

                            <div>
                                <span>Overall performance</span>
                                <strong>
                                    {summary.overall_remark ||
                                        getPerformance(averageValue)}
                                </strong>
                            </div>

                            {summary.position_description && (
                                <div>
                                    <span>Class position</span>
                                    <strong>{summary.position_description}</strong>
                                </div>
                            )}

                        </div>

                        {reportCard.teacher_comment && (
                            <div className="student-results-comment">
                                <h4>Teacher's comment</h4>
                                <p>{reportCard.teacher_comment.teacher_comment}</p>
                                <small>
                                    {reportCard.teacher_comment.teacher_name}
                                </small>
                            </div>
                        )}

                    </section>
                </>
            )}

        </div>
    );
}

export default StudentResults;