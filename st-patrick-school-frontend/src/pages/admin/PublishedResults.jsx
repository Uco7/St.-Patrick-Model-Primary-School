import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    Search,
    RefreshCw,
    FileCheck2,
    Eye,
    AlertCircle,
    X,
    Users,
    Trophy,
    BookOpen,
    Layers,
    Download,
    Printer
} from "lucide-react";

import AdminLayout from "../../components/AdminLayout";

import {
    fetchAcademicPeriodsThunk,
    fetchAllClassesThunk,
    fetchResultSubmissionsThunk,
    fetchResultsForReviewThunk,
    fetchClassSummaryThunk,
    clearReviewSelection,
    clearClassSummary
} from "../../features/studentManagement/resultManagementSlice";

import "../../styles/resultReview.css";
import "../../styles/publishedResults.css";

// ========================================
// HELPERS
// ========================================

const getSubmissionId = (item) => item.submission_id ?? item.id;

const getPeriodId = (item) =>
    item.academic_period_id ??
    item.academicPeriodId ??
    item.period_id ??
    "";

const getClassId = (item) =>
    item.class_id ?? item.classId ?? item.class?.id ?? "";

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
        period.academic_year ?? period.academicYear ?? period.year ?? "";

    const term =
        period.term ?? period.term_name ?? period.termName ?? "";

    return (
        [year, term].filter(Boolean).join(" - ") ||
        period.name ||
        "Academic period"
    );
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

    return Number(student.ca_score || 0) + Number(student.exam_score || 0);
};

const ordinal = (number) => {
    const lastTwo = number % 100;

    if (lastTwo >= 11 && lastTwo <= 13) return `${number}th`;

    const suffix = { 1: "st", 2: "nd", 3: "rd" }[number % 10] || "th";

    return `${number}${suffix}`;
};

const csvCell = (value) => {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
};

// ========================================
// PAGE
// ========================================

const PublishedResults = () => {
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

        classSummary,
        loadingClassSummary,
        classSummaryError
    } = useSelector((state) => state.resultManagement);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedPeriod, setSelectedPeriod] = useState("all");
    const [selectedClass, setSelectedClass] = useState("all");

    const [selectedSubmission, setSelectedSubmission] = useState(null);

    const canLoadClass =
        /^\d+$/.test(selectedClass) && /^\d+$/.test(selectedPeriod);

    // ========================================
    // INITIAL DATA
    // ========================================

    useEffect(() => {
        dispatch(fetchAcademicPeriodsThunk());
        dispatch(fetchAllClassesThunk());
        dispatch(fetchResultSubmissionsThunk("published"));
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

    const refreshPage = () => {
        dispatch(fetchAcademicPeriodsThunk());
        dispatch(fetchAllClassesThunk());
        dispatch(fetchResultSubmissionsThunk("published"));

        if (canLoadClass) {
            dispatch(
                fetchClassSummaryThunk({
                    classId: selectedClass,
                    academicPeriodId: selectedPeriod
                })
            );
        }
    };

    // ========================================
    // PUBLISHED ONLY
    // ========================================

    const published = useMemo(
        () =>
            resultSubmissions.filter(
                (item) =>
                    String(item.status || "").toLowerCase() === "published"
            ),
        [resultSubmissions]
    );

    const filtered = useMemo(() => {
        const search = searchTerm.toLowerCase();

        return published.filter((submission) => {
            const matchesSearch =
                getClassName(submission).toLowerCase().includes(search) ||
                getSubjectName(submission).toLowerCase().includes(search) ||
                getTeacherName(submission).toLowerCase().includes(search);

            const matchesPeriod =
                selectedPeriod === "all" ||
                String(getPeriodId(submission)) === selectedPeriod;

            const matchesClass =
                selectedClass === "all" ||
                String(getClassId(submission)) === selectedClass ||
                getClassName(submission) === selectedClass;

            return matchesSearch && matchesPeriod && matchesClass;
        });
    }, [published, searchTerm, selectedPeriod, selectedClass]);

    const summary = useMemo(() => {
        const classNames = new Set(published.map(getClassName));
        const periodIds = new Set(
            published.map((item) => String(getPeriodId(item)))
        );

        const dates = published
            .map((item) =>
                new Date(
                    item.published_at ??
                    item.updated_at ??
                    item.submitted_at ??
                    item.created_at
                ).getTime()
            )
            .filter((time) => !Number.isNaN(time));

        return {
            subjects: published.length,
            classes: classNames.size,
            periods: periodIds.size,
            latest: dates.length ? Math.max(...dates) : null
        };
    }, [published]);

    // ========================================
    // VIEW SUBJECT SCORES
    // ========================================

    const openView = (submission) => {
        setSelectedSubmission(submission);
        dispatch(clearReviewSelection());
        dispatch(fetchResultsForReviewThunk({
            submissionId: getSubmissionId(submission),
            view: "published"
        }));
    };

    const closeView = () => {
        setSelectedSubmission(null);
        dispatch(clearReviewSelection());
    };

    // ========================================
    // EXPORT / PRINT CLASS RESULTS
    // ========================================

    const exportClassCsv = () => {
        if (!classSummary) return;

        const header = [
            "Student",
            "Admission number",
            ...classSummary.subjects.map((subject) => subject.subject_name),
            "Total",
            "Average",
            "Position"
        ];

        const rows = classSummary.students.map((student) => [
            student.full_name,
            student.admission_number || "",
            ...classSummary.subjects.map((subject) => {
                const score = student.scores?.[subject.subject_id];
                return score === null || score === undefined ? "" : score;
            }),
            student.subjects_completed > 0 ? student.total_obtained : "",
            student.average ?? "",
            student.position ?? ""
        ]);

        const csv = [header, ...rows]
            .map((row) => row.map(csvCell).join(","))
            .join("\n");

        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");

        link.href = url;
        link.download = `${classSummary.class?.class_name || "class"}-results.csv`
            .replace(/\s+/g, "-")
            .toLowerCase();

        document.body.appendChild(link);
        link.click();
        link.remove();
        URL.revokeObjectURL(url);
    };

    // ========================================
    // MODAL TOTALS
    // ========================================

    const totalStudents = reviewResults.length;

    // ========================================
    // RENDER
    // ========================================

    return (
        <AdminLayout>
            <div className="result-review-page published-results-page">

                {/* HEADER */}

                <div className="rr-page-header">
                    <div>
                        <span className="rr-eyebrow">
                            ACADEMIC MANAGEMENT
                        </span>

                        <h1>Published Results</h1>

                        <p>
                            Every result students can currently see. Browse by
                            subject, or pick a class and term to view the full
                            class sheet with positions.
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

                {/* SUMMARY */}

                <div className="rr-summary-grid">

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-green">
                            <BookOpen size={21} />
                        </div>

                        <div>
                            <span>Published subjects</span>
                            <strong>{summary.subjects}</strong>
                        </div>
                    </div>

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-blue">
                            <Users size={21} />
                        </div>

                        <div>
                            <span>Classes covered</span>
                            <strong>{summary.classes}</strong>
                        </div>
                    </div>

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-purple">
                            <Layers size={21} />
                        </div>

                        <div>
                            <span>Academic periods</span>
                            <strong>{summary.periods}</strong>
                        </div>
                    </div>

                    <div className="rr-summary-card">
                        <div className="rr-summary-icon rr-icon-orange">
                            <FileCheck2 size={21} />
                        </div>

                        <div>
                            <span>Latest publication</span>
                            <strong className="pr-small-value">
                                {summary.latest
                                    ? formatDate(summary.latest)
                                    : "—"}
                            </strong>
                        </div>
                    </div>

                </div>

                {/* FILTERS + SUBJECT LIST */}

                <section className="rr-panel pr-no-print">

                    <div className="rr-section-heading">
                        <div>
                            <h2>Published subjects</h2>
                            <p>
                                Select a class and an academic period to also
                                load the class sheet below.
                            </p>
                        </div>

                        <span className="rr-result-count">
                            {filtered.length} published
                        </span>
                    </div>

                    <div className="rr-filters pr-filters">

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
                                    schoolClass.id ?? schoolClass.class_id;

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

                    </div>

                    {loadingSubmissions && resultSubmissions.length === 0 ? (
                        <div className="rr-empty-state">
                            <RefreshCw className="rr-spin" size={27} />
                            <p>Loading published results...</p>
                        </div>
                    ) : submissionsError ? (
                        <div className="rr-error-state">
                            <AlertCircle size={22} />
                            <p>{submissionsError}</p>

                            <button onClick={refreshPage}>Try again</button>
                        </div>
                    ) : filtered.length === 0 ? (
                        <div className="rr-empty-state">
                            <FileCheck2 size={35} />
                            <h3>No published results found</h3>
                            <p>
                                Nothing published matches your filters yet.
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
                                        <th>Published</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filtered.map((submission) => (
                                        <tr key={getSubmissionId(submission)}>
                                            <td>
                                                <strong>
                                                    {getClassName(submission)}
                                                </strong>
                                            </td>

                                            <td>{getSubjectName(submission)}</td>

                                            <td>{getPeriodLabel(submission)}</td>

                                            <td>
                                                {getTeacherName(submission)}

                                                {submission.source === "admin" && (
                                                    <span className="rr-source rr-source-admin">
                                                        Admin
                                                    </span>
                                                )}
                                            </td>

                                            <td>
                                                <span className="rr-progress">
                                                    {submission.results_count ?? "—"}
                                                    {" / "}
                                                    {submission.total_students ?? "—"}
                                                </span>
                                            </td>

                                            <td>
                                                {formatDate(
                                                    submission.published_at ??
                                                    submission.updated_at ??
                                                    submission.submitted_at ??
                                                    submission.created_at
                                                )}
                                            </td>

                                            <td>
                                                <button
                                                    type="button"
                                                    className="rr-review-button"
                                                    onClick={() =>
                                                        openView(submission)
                                                    }
                                                >
                                                    <Eye size={15} />
                                                    View scores
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </section>

                {/* CLASS SHEET */}

                <section className="rr-panel rr-class-workflow">

                    <div className="rr-section-heading">
                        <div>
                            <h2>Class sheet</h2>
                            <p>
                                Final scores, totals and positions for one
                                class and term.
                            </p>
                        </div>

                        {classSummary && (
                            <div className="pr-actions pr-no-print">
                                <button
                                    type="button"
                                    className="rr-secondary-button"
                                    onClick={exportClassCsv}
                                >
                                    <Download size={16} />
                                    Export CSV
                                </button>

                                <button
                                    type="button"
                                    className="rr-secondary-button"
                                    onClick={() => window.print()}
                                >
                                    <Printer size={16} />
                                    Print
                                </button>
                            </div>
                        )}
                    </div>

                    {!canLoadClass ? (
                        <div className="rr-empty-state">
                            <Trophy size={32} />
                            <h3>Select a class and an academic period</h3>
                            <p>
                                Use the filters above to load the full class
                                sheet.
                            </p>
                        </div>
                    ) : loadingClassSummary && !classSummary ? (
                        <div className="rr-empty-state">
                            <RefreshCw className="rr-spin" size={25} />
                            <p>Loading class sheet...</p>
                        </div>
                    ) : classSummaryError ? (
                        <div className="rr-error-state">
                            <AlertCircle size={22} />
                            <p>{classSummaryError}</p>

                            <button onClick={refreshPage}>Try again</button>
                        </div>
                    ) : classSummary && (
                        <>
                            {!classSummary.all_published && (
                                <div className="rr-workflow-notice">
                                    <AlertCircle size={20} />

                                    <div>
                                        <strong>
                                            This class is not fully published
                                        </strong>
                                        <p className="pr-notice-text">
                                            Some subjects are still waiting for
                                            review or publication, so positions
                                            may change. Finish it from the
                                            Result Review page.
                                        </p>
                                    </div>
                                </div>
                            )}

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

                            <div className="rr-class-block">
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
                                                                student.scores?.[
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

                                                    <td>{student.average ?? "—"}</td>

                                                    <td>
                                                        {student.position ? (
                                                            <span className="rr-position">
                                                                {ordinal(student.position)}
                                                            </span>
                                                        ) : (
                                                            "—"
                                                        )}
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            </div>
                        </>
                    )}
                </section>

                {/* SUBJECT SCORES MODAL (read only) */}

                {selectedSubmission && (
                    <div
                        className="rr-modal-overlay"
                        onMouseDown={(event) => {
                            if (event.target === event.currentTarget) {
                                closeView();
                            }
                        }}
                    >
                        <div
                            className="rr-modal"
                            role="dialog"
                            aria-modal="true"
                            aria-labelledby="pr-modal-title"
                        >

                            <div className="rr-modal-header">
                                <div>
                                    <span className="rr-eyebrow">
                                        PUBLISHED RESULTS
                                    </span>

                                    <h2 id="pr-modal-title">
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
                                    onClick={closeView}
                                    aria-label="Close"
                                >
                                    <X size={21} />
                                </button>
                            </div>

                            <div className="rr-review-summary">
                                <div>
                                    <span>Total students</span>
                                    <strong>{totalStudents}</strong>
                                </div>

                                <div>
                                    <span>Status</span>
                                    <strong>
                                        <span className="rr-status rr-status-published">
                                            Published
                                        </span>
                                    </strong>
                                </div>

                                <div>
                                    <span>Published on</span>
                                    <strong>
                                        {formatDate(
                                            selectedSubmission.published_at ??
                                            selectedSubmission.updated_at ??
                                            selectedSubmission.submitted_at ??
                                            selectedSubmission.created_at
                                        )}
                                    </strong>
                                </div>
                            </div>

                            <div className="rr-modal-body">

                                <div className="rr-score-heading">
                                    <h3>Student scores</h3>
                                    <p>
                                        CA is marked over 40 and examination
                                        over 60.
                                    </p>
                                </div>

                                {loadingReviewResults ? (
                                    <div className="rr-empty-state">
                                        <RefreshCw size={25} className="rr-spin" />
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

                                                        <td>{getScore(student.ca_score)}</td>

                                                        <td>{getScore(student.exam_score)}</td>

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

                            </div>

                            {selectedSubmission.admin_comment && (
                                <div className="rr-comment-box">
                                    <label>Admin comment</label>
                                    <p className="rr-comment-text">
                                        {selectedSubmission.admin_comment}
                                    </p>
                                </div>
                            )}

                            <div className="rr-modal-footer">
                                <button
                                    type="button"
                                    className="rr-secondary-button"
                                    onClick={closeView}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}

            </div>
        </AdminLayout>
    );
};

export default PublishedResults;
