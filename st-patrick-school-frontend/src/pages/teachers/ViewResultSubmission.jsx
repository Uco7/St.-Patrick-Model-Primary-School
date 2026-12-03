
import { useCallback, useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, useParams } from "react-router-dom";

import {
    ArrowLeft,
    FileText,
    Users,
    CalendarDays,
    CheckCircle,
    Clock,
    AlertCircle,
    Save,
    Send,
    Edit3,
    RotateCcw,
    Calculator,
    BookOpen,
    AlertTriangle
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    capitalize,
    describeSave,
    formatDate,
    getApiMessage,
    getGrade,
    getMySubmission,
    getPeriodLabel,
    saveScoreRows,
    submitResults
} from "../../services/teacher/teacherService";

import {
    fetchMySubmissionsThunk
} from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortalExtras.css";
import "../../styles/teacherResultCorrection.css";


const CA_MAX = 40;
const EXAM_MAX = 60;

const toInput = (value) =>
    value === null || value === undefined
        ? ""
        : String(Number(value));

const isBlank = (value) => String(value).trim() === "";

const isValidScore = (value, max) => {
    if (isBlank(value)) return false;

    const number = Number(value);

    return (
        Number.isFinite(number) &&
        number >= 0 &&
        number <= max
    );
};


function ViewResultSubmission() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // ========================================
    // LOCAL STATE
    // ========================================

    const [submission, setSubmission] = useState(null);
    const [rows, setRows] = useState([]);
    const [original, setOriginal] = useState({});

    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [busy, setBusy] = useState(false);

    const [message, setMessage] = useState(null);
    const [editMode, setEditMode] = useState(false);


    // ========================================
    // LOAD SUBMISSION
    // ========================================

    const load = useCallback(async () => {
        const data = await getMySubmission(id);

        const mapped = (data.results || []).map((row) => ({
            result_id: row.result_id ?? null,
            student_id: row.student_id,
            admission_number: row.admission_number,
            full_name: row.full_name,
            ca_score: toInput(row.ca_score),
            exam_score: toInput(row.exam_score)
        }));

        setSubmission(data.submission);
        setRows(mapped);

        setOriginal(
            Object.fromEntries(
                mapped.map((row) => [
                    row.student_id,
                    `${row.ca_score}|${row.exam_score}`
                ])
            )
        );

        return data;
    }, [id]);


    useEffect(() => {
        let cancelled = false;

        const initialize = async () => {
            setLoading(true);
            setError("");

            try {
                await load();
            } catch (requestError) {
                if (!cancelled) {
                    setError(
                        getApiMessage(
                            requestError,
                            "Could not load this submission."
                        )
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        };

        initialize();

        return () => {
            cancelled = true;
        };
    }, [load]);


    // ========================================
    // SUBMISSION STATUS
    // ========================================

    const status = String(
        submission?.status || ""
    ).toLowerCase();

    const adminComment = submission?.admin_comment;

    const canEdit =
        status === "submitted" ||
        status === "rejected";

    const isRejected = status === "rejected";

    const isApproved =
        status === "approved" ||
        status === "published";


    // ========================================
    // SCORE ROW STATUS
    // ========================================

    const rowState = useCallback((row) => {
        const caBlank = isBlank(row.ca_score);
        const examBlank = isBlank(row.exam_score);

        const changed =
            `${row.ca_score}|${row.exam_score}` !==
            original[row.student_id];

        const invalid =
            (!caBlank && !isValidScore(row.ca_score, CA_MAX)) ||
            (!examBlank && !isValidScore(row.exam_score, EXAM_MAX));

        return {
            complete: !caBlank && !examBlank,
            invalid,
            changed
        };
    }, [original]);


    // ========================================
    // SCORE SUMMARY
    // ========================================

    const summary = useMemo(() => {
        const states = rows.map((row) => rowState(row));

        const completed = states.filter(
            (state) => state.complete && !state.invalid
        ).length;

        return {
            total: rows.length,
            completed,
            missing: states.filter(
                (state) => !state.complete
            ).length,
            invalid: states.filter(
                (state) => state.invalid
            ).length,
            changed: states.filter(
                (state) => state.changed
            ).length
        };
    }, [rows, rowState]);


    // ========================================
    // CLASS AVERAGE
    // ========================================

    const average = useMemo(() => {
        const scored = rows.filter((row) => {
            const state = rowState(row);

            return state.complete && !state.invalid;
        });

        if (!scored.length) return "0.0";

        const total = scored.reduce(
            (sum, row) =>
                sum +
                Number(row.ca_score) +
                Number(row.exam_score),
            0
        );

        return (total / scored.length).toFixed(1);
    }, [rows, rowState]);


    // ========================================
    // UPDATE STUDENT SCORE
    // ========================================

    const updateRow = (studentId, field, value) => {
        if (value !== "" && !/^\d*\.?\d*$/.test(value)) {
            return;
        }

        setRows((current) =>
            current.map((row) =>
                row.student_id === studentId
                    ? { ...row, [field]: value }
                    : row
            )
        );

        setMessage(null);
    };


    // ========================================
    // RESET UNSAVED CHANGES
    // ========================================

    const handleResetChanges = () => {
        const confirmed = window.confirm(
            "Discard all unsaved changes?"
        );

        if (!confirmed) return;

        setRows((current) =>
            current.map((row) => {
                const saved = original[row.student_id] || "|";
                const [ca, exam] = saved.split("|");

                return {
                    ...row,
                    ca_score: ca,
                    exam_score: exam
                };
            })
        );

        setMessage({
            type: "info",
            text: "Unsaved changes have been discarded."
        });
    };


    // ========================================
    // VALIDATE SCORES
    // ========================================

    const validateScores = (requireComplete = false) => {
        const invalidRows = rows.filter((row) => {
            return rowState(row).invalid;
        });

        if (invalidRows.length > 0) {
            return `${invalidRows.length} student(s) have invalid scores. CA must be 0-${CA_MAX} and examination must be 0-${EXAM_MAX}.`;
        }

        if (requireComplete) {
            const incompleteRows = rows.filter((row) => {
                return !rowState(row).complete;
            });

            if (incompleteRows.length > 0) {
                return `${incompleteRows.length} student(s) still have incomplete scores. Complete every row before resubmitting.`;
            }
        }

        return null;
    };


    // ========================================
    // SAVE CHANGES
    // ========================================

    const saveChanges = async () => {
        const toSave = rows.filter((row) => {
            const state = rowState(row);

            return (
                state.complete &&
                !state.invalid &&
                state.changed
            );
        });

        if (toSave.length === 0) {
            return {
                saved: 0,
                failed: []
            };
        }

        const outcome = await saveScoreRows({
            rows: toSave,
            class_subject_id: submission.class_subject_id,
            academic_period_id: submission.academic_period_id
        });

        if (outcome.failed.length === 0) {
            await load();
        }

        return outcome;
    };


    // ========================================
    // SAVE BUTTON
    // ========================================

    const handleSave = async () => {
        const validationError = validateScores();

        if (validationError) {
            setMessage({
                type: "error",
                text: validationError
            });

            return;
        }

        if (summary.changed === 0) {
            setMessage({
                type: "info",
                text: "There are no changes to save."
            });

            return;
        }

        setBusy(true);
        setMessage(null);

        try {
            const outcome = await saveChanges();

            setMessage({
                type: outcome.failed.length > 0 ? "error" : "success",
                text: describeSave(outcome)
            });

        } catch (requestError) {
            setMessage({
                type: "error",
                text: getApiMessage(
                    requestError,
                    "Could not save the scores."
                )
            });
        } finally {
            setBusy(false);
        }
    };


    // ========================================
    // SAVE AND RESUBMIT
    // ========================================

    const handleResubmit = async () => {
        const validationError = validateScores(true);

        if (validationError) {
            setMessage({
                type: "error",
                text: validationError
            });

            return;
        }

        if (summary.changed === 0 && !isRejected) {
            setMessage({
                type: "info",
                text: "No corrections have been made. Please edit at least one score before resubmitting."
            });

            return;
        }

        const confirmed = window.confirm(
            "Save these corrections and resubmit the results for administrator review?"
        );

        if (!confirmed) return;

        setBusy(true);
        setMessage(null);

        try {
            const outcome = await saveChanges();

            if (outcome.failed.length > 0) {
                setMessage({
                    type: "error",
                    text: describeSave(outcome)
                });

                return;
            }

            await submitResults({
                class_subject_id: submission.class_subject_id,
                academic_period_id: submission.academic_period_id
            });

            await load();

            dispatch(
                fetchMySubmissionsThunk({ force: true })
            );

            setEditMode(false);

            setMessage({
                type: "success",
                text: `${submission.subject_name} results have been resubmitted for administrator review.`
            });

        } catch (requestError) {
            setMessage({
                type: "error",
                text: getApiMessage(
                    requestError,
                    "Could not resubmit the results."
                )
            });
        } finally {
            setBusy(false);
        }
    };


    // ========================================
    // LOADING SCREEN
    // ========================================

    if (loading) {
        return (
            <TeacherLayout>
                <div className="result-correction-page">
                    <div className="correction-loading">
                        <div className="correction-spinner"></div>
                        <p>Loading result submission...</p>
                    </div>
                </div>
            </TeacherLayout>
        );
    }


    // ========================================
    // ERROR SCREEN
    // ========================================

    if (error) {
        return (
            <TeacherLayout>
                <div className="result-correction-page">

                    <button
                        className="correction-back-button"
                        onClick={() => navigate("/teacher/result-submissions")}
                    >
                        <ArrowLeft size={18} />
                        Back to Submissions
                    </button>

                    <div className="correction-error-screen">
                        <AlertCircle size={35} />
                        <h3>Unable to load submission</h3>
                        <p>{error}</p>
                    </div>

                </div>
            </TeacherLayout>
        );
    }


    // ========================================
    // MAIN UI
    // ========================================

    return (
        <TeacherLayout>
            <div className="result-correction-page">

                {/* PAGE HEADER */}

                <div className="correction-page-header">

                    <div className="correction-heading-left">

                        <button
                            className="correction-back-button"
                            onClick={() => navigate("/teacher/result-submissions")}
                        >
                            <ArrowLeft size={18} />
                        </button>

                        <div>
                            <span className="correction-eyebrow">
                                TEACHER PORTAL / RESULT MANAGEMENT
                            </span>

                            <h2>Result Correction Workspace</h2>

                            <p>
                                Review, correct and resubmit student results.
                            </p>
                        </div>

                    </div>

                    <span className={`correction-status ${status}`}>
                        {capitalize(status)}
                    </span>

                </div>


                {/* FEEDBACK MESSAGE */}

                {message && (
                    <div className={`correction-feedback ${message.type}`}>
                        {message.type === "success" ? (
                            <CheckCircle size={19} />
                        ) : (
                            <AlertCircle size={19} />
                        )}

                        <span>{message.text}</span>
                    </div>
                )}


                {/* ADMIN REJECTION COMMENT */}

                {isRejected && adminComment && (
                    <div className="correction-admin-feedback">

                        <div className="correction-admin-icon">
                            <AlertTriangle size={22} />
                        </div>

                        <div>
                            <span>ADMINISTRATOR FEEDBACK</span>
                            <h3>Corrections Required</h3>
                            <p>{adminComment}</p>
                        </div>

                    </div>
                )}


                {/* SUBMISSION INFORMATION */}

                <div className="correction-information-card">

                    <div className="correction-information-heading">

                        <div className="correction-subject-icon">
                            <BookOpen size={25} />
                        </div>

                        <div>
                            <span>RESULT SUBMISSION</span>
                            <h3>{submission?.subject_name}</h3>
                            <p>{submission?.class_name}</p>
                        </div>

                    </div>


                    <div className="correction-information-details">

                        <div>
                            <CalendarDays size={18} />
                            <span>
                                <small>Academic Period</small>
                                <strong>
                                    {getPeriodLabel(submission) || "-"}
                                </strong>
                            </span>
                        </div>

                        <div>
                            <FileText size={18} />
                            <span>
                                <small>Subject</small>
                                <strong>
                                    {submission?.subject_name}
                                </strong>
                            </span>
                        </div>

                        <div>
                            <Clock size={18} />
                            <span>
                                <small>Submission Date</small>
                                <strong>
                                    {formatDate(
                                        submission?.submitted_at ||
                                        submission?.created_at
                                    )}
                                </strong>
                            </span>
                        </div>

                        <div>
                            <Users size={18} />
                            <span>
                                <small>Students</small>
                                <strong>{rows.length}</strong>
                            </span>
                        </div>

                    </div>

                </div>


                {/* SUMMARY CARDS */}

                <div className="correction-summary-grid">

                    <div className="correction-summary-card">
                        <div className="correction-summary-icon blue">
                            <Users size={22} />
                        </div>

                        <div>
                            <span>Total Students</span>
                            <strong>{summary.total}</strong>
                        </div>
                    </div>


                    <div className="correction-summary-card">
                        <div className="correction-summary-icon green">
                            <Calculator size={22} />
                        </div>

                        <div>
                            <span>Class Average</span>
                            <strong>{average}%</strong>
                        </div>
                    </div>


                    <div className="correction-summary-card">
                        <div className="correction-summary-icon orange">
                            <Edit3 size={22} />
                        </div>

                        <div>
                            <span>Modified Scores</span>
                            <strong>{summary.changed}</strong>
                        </div>
                    </div>


                    <div className="correction-summary-card">
                        <div className="correction-summary-icon purple">
                            <CheckCircle size={22} />
                        </div>

                        <div>
                            <span>Completed Scores</span>
                            <strong>
                                {summary.completed}/{summary.total}
                            </strong>
                        </div>
                    </div>

                </div>


                {/* APPROVED RESULT NOTICE */}

                {isApproved && (
                    <div className="correction-approved-notice">
                        <CheckCircle size={20} />
                        <div>
                            <strong>Result is {capitalize(status)}</strong>
                            <p>
                                This submission is read-only. You cannot
                                modify or resubmit it.
                            </p>
                        </div>
                    </div>
                )}


                {/* RESULT TABLE */}

                <div className="correction-results-card">

                    <div className="correction-results-header">

                        <div>
                            <h3>Student Scores</h3>
                            <p>
                                {submission?.subject_name} ·{" "}
                                {submission?.class_name}
                            </p>
                        </div>

                        {canEdit && (
                            <div className="correction-edit-label">
                                <Edit3 size={15} />
                                Editing enabled
                            </div>
                        )}

                    </div>


                    {/* SCORING GUIDE */}

                    <div className="correction-scoring-guide">
                        <span>SCORING GUIDE</span>

                        <div>
                            <span>CA: {CA_MAX} marks</span>
                            <span>Exam: {EXAM_MAX} marks</span>
                            <strong>Total: 100 marks</strong>
                        </div>
                    </div>


                    {/* SCORE VALIDATION SUMMARY */}

                    {canEdit && (
                        <div className="correction-progress">

                            <div className="correction-progress-heading">
                                <span>Score completion</span>
                                <strong>
                                    {summary.total > 0
                                        ? Math.round(
                                            (summary.completed / summary.total) * 100
                                        )
                                        : 0}%
                                </strong>
                            </div>

                            <div className="correction-progress-track">
                                <div
                                    className="correction-progress-fill"
                                    style={{
                                        width: `${
                                            summary.total > 0
                                                ? (summary.completed / summary.total) * 100
                                                : 0
                                        }%`
                                    }}
                                />
                            </div>

                            <div className="correction-progress-footer">
                                <span>{summary.completed} completed</span>
                                <span>{summary.missing} incomplete</span>
                            </div>

                        </div>
                    )}


                    {/* TABLE */}

                    <div className="correction-table-wrapper">

                        <table className="correction-table">

                            <thead>
                                <tr>
                                    <th>S/N</th>
                                    <th>Admission Number</th>
                                    <th>Student Name</th>
                                    <th>CA ({CA_MAX})</th>
                                    <th>Exam ({EXAM_MAX})</th>
                                    <th>Total</th>
                                    <th>Grade</th>
                                    <th>Status</th>
                                </tr>
                            </thead>


                            <tbody>

                                {rows.length === 0 && (
                                    <tr>
                                        <td colSpan="8" className="correction-empty">
                                            No students found in this submission.
                                        </td>
                                    </tr>
                                )}


                                {rows.map((row, index) => {
                                    const state = rowState(row);

                                    const total =
                                        state.complete && !state.invalid
                                            ? Number(row.ca_score) +
                                              Number(row.exam_score)
                                            : null;

                                    return (
                                        <tr
                                            key={row.student_id ?? index}
                                            className={state.changed ? "modified-row" : ""}
                                        >

                                            <td>{index + 1}</td>

                                            <td className="correction-admission">
                                                {row.admission_number}
                                            </td>

                                            <td className="correction-student-name">
                                                {row.full_name}
                                            </td>


                                            {/* CA */}

                                            <td>
                                                {canEdit ? (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={CA_MAX}
                                                        step="0.01"
                                                        value={row.ca_score}
                                                        disabled={busy}
                                                        className={
                                                            !isBlank(row.ca_score) &&
                                                            !isValidScore(row.ca_score, CA_MAX)
                                                                ? "invalid-score"
                                                                : ""
                                                        }
                                                        onChange={(event) =>
                                                            updateRow(
                                                                row.student_id,
                                                                "ca_score",
                                                                event.target.value
                                                            )
                                                        }
                                                    />
                                                ) : (
                                                    row.ca_score || "-"
                                                )}
                                            </td>


                                            {/* EXAM */}

                                            <td>
                                                {canEdit ? (
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        max={EXAM_MAX}
                                                        step="0.01"
                                                        value={row.exam_score}
                                                        disabled={busy}
                                                        className={
                                                            !isBlank(row.exam_score) &&
                                                            !isValidScore(row.exam_score, EXAM_MAX)
                                                                ? "invalid-score"
                                                                : ""
                                                        }
                                                        onChange={(event) =>
                                                            updateRow(
                                                                row.student_id,
                                                                "exam_score",
                                                                event.target.value
                                                            )
                                                        }
                                                    />
                                                ) : (
                                                    row.exam_score || "-"
                                                )}
                                            </td>


                                            {/* TOTAL */}

                                            <td className="correction-total">
                                                {total !== null ? total : "-"}
                                            </td>


                                            {/* GRADE */}

                                            <td>
                                                {total !== null ? (
                                                    <span
                                                        className={`correction-grade grade-${getGrade(total).toLowerCase()}`}
                                                    >
                                                        {getGrade(total)}
                                                    </span>
                                                ) : (
                                                    "-"
                                                )}
                                            </td>


                                            {/* ROW STATUS */}

                                            <td>
                                                {state.invalid ? (
                                                    <span className="correction-row-status invalid">
                                                        Invalid
                                                    </span>
                                                ) : state.changed ? (
                                                    <span className="correction-row-status modified">
                                                        Modified
                                                    </span>
                                                ) : state.complete ? (
                                                    <span className="correction-row-status complete">
                                                        Complete
                                                    </span>
                                                ) : (
                                                    <span className="correction-row-status pending">
                                                        Incomplete
                                                    </span>
                                                )}
                                            </td>

                                        </tr>
                                    );
                                })}

                            </tbody>

                        </table>

                    </div>


                    {/* VALIDATION MESSAGES */}

                    {canEdit && summary.invalid > 0 && (
                        <div className="correction-validation-error">
                            <AlertCircle size={18} />
                            {summary.invalid} student(s) have invalid scores.
                            Check the highlighted score fields.
                        </div>
                    )}


                    {/* ACTION BUTTONS */}

                    {canEdit && (
                        <div className="correction-action-footer">

                            <div className="correction-action-information">
                                <strong>
                                    {summary.changed > 0
                                        ? `${summary.changed} student score(s) modified`
                                        : "No unsaved changes"}
                                </strong>

                                <span>
                                    Save your corrections before resubmitting.
                                </span>
                            </div>


                            <div className="correction-action-buttons">

                                <button
                                    type="button"
                                    className="correction-reset-button"
                                    disabled={busy || summary.changed === 0}
                                    onClick={handleResetChanges}
                                >
                                    <RotateCcw size={17} />
                                    Reset
                                </button>


                                <button
                                    type="button"
                                    className="correction-save-button"
                                    disabled={
                                        busy ||
                                        summary.changed === 0 ||
                                        summary.invalid > 0
                                    }
                                    onClick={handleSave}
                                >
                                    <Save size={17} />
                                    {busy ? "Saving..." : "Save Changes"}
                                </button>


                                <button
                                    type="button"
                                    className="correction-resubmit-button"
                                    disabled={
                                        busy ||
                                        rows.length === 0 ||
                                        summary.missing > 0 ||
                                        summary.invalid > 0 ||
                                        (summary.changed === 0 && !isRejected)
                                    }
                                    onClick={handleResubmit}
                                >
                                    <Send size={17} />
                                    {busy ? "Processing..." : "Save & Resubmit"}
                                </button>

                            </div>

                        </div>
                    )}

                </div>

            </div>
        </TeacherLayout>
    );
}

export default ViewResultSubmission;
