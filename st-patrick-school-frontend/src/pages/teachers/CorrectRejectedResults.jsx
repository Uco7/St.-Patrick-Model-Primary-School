import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch } from "react-redux";
import {
    ArrowLeft,
    AlertCircle,
    Save,
    RefreshCw,
    Users
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    describeSave,
    getApiMessage,
    getGrade,
    getMySubmission,
    getPeriodLabel,
    saveScoreRows,
    submitResults
} from "../../services/teacher/teacherService";

import { fetchMySubmissionsThunk } from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortalExtras.css";

const EDITABLE_STATUSES = ["rejected", "draft"];

const toInput = (value) =>
    value === null || value === undefined ? "" : String(value);

function CorrectRejectedResults() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    const [submission, setSubmission] = useState(null);
    const [students, setStudents] = useState([]);
    const [original, setOriginal] = useState({});

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            setLoading(true);

            try {
                const data = await getMySubmission(id);

                if (cancelled) return;

                const rows = (data.results || []).map((row) => ({
                    ...row,
                    ca_score: toInput(row.ca_score),
                    exam_score: toInput(row.exam_score)
                }));

                setSubmission(data.submission);
                setStudents(rows);
                setOriginal(
                    Object.fromEntries(
                        rows.map((row) => [
                            row.student_id,
                            { ca: row.ca_score, exam: row.exam_score }
                        ])
                    )
                );
            } catch (error) {
                if (cancelled) return;

                setMessage({
                    type: "error",
                    text: getApiMessage(error, "Could not load this submission.")
                });
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [id, reloadKey]);

    const editable = submission
        ? EDITABLE_STATUSES.includes(submission.status)
        : false;

    const reason =
        submission?.admin_comment ||
        submission?.rejection_reason ||
        "No reason was provided.";

    const updateScore = (studentId, field, value) => {
        const maximum = field === "ca_score" ? 40 : 60;

        if (value !== "" && (!/^\d+$/.test(value) || Number(value) > maximum)) {
            return;
        }

        setStudents((previous) =>
            previous.map((student) =>
                student.student_id === studentId
                    ? { ...student, [field]: value }
                    : student
            )
        );
    };

    const getTotal = (student) =>
        Number(student.ca_score || 0) + Number(student.exam_score || 0);

    const isComplete = (student) =>
        student.ca_score !== "" && student.exam_score !== "";

    const incompleteStudents = students.filter((student) => !isComplete(student));

    const changedRows = students.filter((student) => {
        const before = original[student.student_id];

        return (
            isComplete(student) &&
            (!before ||
                before.ca !== student.ca_score ||
                before.exam !== student.exam_score)
        );
    });

    const persistChanges = async () => {
        if (changedRows.length === 0) {
            return { saved: 0, failed: [] };
        }

        return saveScoreRows({
            rows: changedRows,
            class_subject_id: submission.class_subject_id,
            academic_period_id: submission.academic_period_id
        });
    };

    const handleSave = async () => {
        if (incompleteStudents.length > 0) {
            setMessage({
                type: "error",
                text: "Please complete all student scores before saving."
            });
            return;
        }

        setSaving(true);
        setMessage(null);

        const outcome = await persistChanges();

        setMessage(describeSave(outcome));
        setSaving(false);
        setReloadKey((key) => key + 1);
    };

    const handleResubmit = async () => {
        if (incompleteStudents.length > 0) {
            setMessage({
                type: "error",
                text: "Please complete all student scores before resubmitting."
            });
            return;
        }

        const confirmed = window.confirm(
            "Are you sure you want to resubmit these corrected results?"
        );

        if (!confirmed) return;

        setSaving(true);
        setMessage(null);

        const outcome = await persistChanges();

        if (outcome.failed.length > 0) {
            setMessage(describeSave(outcome));
            setSaving(false);
            setReloadKey((key) => key + 1);
            return;
        }

        try {
            await submitResults({
                class_subject_id: submission.class_subject_id,
                academic_period_id: submission.academic_period_id
            });

            await dispatch(fetchMySubmissionsThunk({ force: true }));

            navigate("/teacher/result-submissions");
        } catch (error) {
            setMessage({
                type: "error",
                text: getApiMessage(error, "Could not resubmit the results.")
            });
            setSaving(false);
        }
    };

    return (
        <TeacherLayout>
            <div className="teacher-page">

                {/* Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Correct Rejected Results</h2>
                        <p>Review feedback and correct the affected student scores.</p>
                    </div>

                    <button
                        className="teacher-back-btn"
                        onClick={() => navigate("/teacher/rejected-results")}
                    >
                        <ArrowLeft size={17} />
                        Back
                    </button>
                </div>

                {message && (
                    <div
                        className={`teacher-message ${message.type}`}
                        role={message.type === "error" ? "alert" : "status"}
                    >
                        {message.text}
                    </div>
                )}

                {loading && (
                    <div className="teacher-message info">Loading submission...</div>
                )}

                {submission && (
                    <>
                        {!editable && (
                            <div className="teacher-message info">
                                This submission is {submission.status} and can no
                                longer be edited.
                            </div>
                        )}

                        {/* Rejection Information */}
                        <div className="teacher-correction-card">

                            <div className="teacher-correction-heading">
                                <div>
                                    <h3>{submission.subject_name}</h3>
                                    <p>
                                        {submission.class_name} ·{" "}
                                        {getPeriodLabel(submission) || "-"}
                                    </p>
                                </div>

                                <span
                                    className={`teacher-submission-status ${submission.status}`}
                                >
                                    {submission.status.charAt(0).toUpperCase() +
                                        submission.status.slice(1)}
                                </span>
                            </div>

                            <div className="teacher-correction-warning">
                                <AlertCircle size={21} />

                                <div>
                                    <strong>Administrator's Feedback</strong>
                                    <p>{reason}</p>
                                </div>
                            </div>

                            <div className="teacher-correction-note">
                                <strong>Correction Instructions</strong>
                                <p>
                                    Review the administrator's feedback and ensure
                                    every student has a valid CA score and examination
                                    score before resubmitting.
                                </p>
                            </div>

                        </div>

                        {/* Score Summary */}
                        <div className="teacher-stats-grid">

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon green">
                                    <Users size={23} />
                                </div>
                                <div>
                                    <p>Total Students</p>
                                    <h3>{students.length}</h3>
                                </div>
                            </div>

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon orange">
                                    <AlertCircle size={23} />
                                </div>
                                <div>
                                    <p>Incomplete Scores</p>
                                    <h3>{incompleteStudents.length}</h3>
                                </div>
                            </div>

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon blue">
                                    <Save size={23} />
                                </div>
                                <div>
                                    <p>Completed Scores</p>
                                    <h3>{students.length - incompleteStudents.length}</h3>
                                </div>
                            </div>

                        </div>

                        {/* Editable Student Scores */}
                        <div className="teacher-panel">

                            <div className="teacher-panel-header">
                                <div>
                                    <h3>Correct Student Scores</h3>
                                    <p>Edit the scores that need correction.</p>
                                </div>
                            </div>

                            <div className="teacher-score-instructions">
                                CA maximum: 40 marks. Examination maximum: 60 marks.
                                Total maximum: 100 marks.
                            </div>

                            <div className="teacher-table-wrapper">
                                <table className="teacher-table teacher-results-table">
                                    <thead>
                                        <tr>
                                            <th>S/N</th>
                                            <th>Admission Number</th>
                                            <th>Student Name</th>
                                            <th>CA (40)</th>
                                            <th>Exam (60)</th>
                                            <th>Total</th>
                                            <th>Grade</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {students.map((student, index) => {
                                            const total = getTotal(student);
                                            const complete = isComplete(student);

                                            return (
                                                <tr key={student.student_id}>
                                                    <td>{index + 1}</td>
                                                    <td>{student.admission_number}</td>
                                                    <td>{student.full_name}</td>

                                                    <td>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="40"
                                                            value={student.ca_score}
                                                            disabled={!editable || saving}
                                                            className="teacher-score-input"
                                                            onChange={(event) =>
                                                                updateScore(
                                                                    student.student_id,
                                                                    "ca_score",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>

                                                    <td>
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max="60"
                                                            value={student.exam_score}
                                                            disabled={!editable || saving}
                                                            className="teacher-score-input"
                                                            onChange={(event) =>
                                                                updateScore(
                                                                    student.student_id,
                                                                    "exam_score",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />
                                                    </td>

                                                    <td>
                                                        <strong>{complete ? total : "-"}</strong>
                                                    </td>

                                                    <td>
                                                        {complete ? (
                                                            <span
                                                                className={`teacher-grade-badge grade-${getGrade(total).toLowerCase()}`}
                                                            >
                                                                {getGrade(total)}
                                                            </span>
                                                        ) : (
                                                            <span className="teacher-incomplete-badge">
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

                            {/* Actions */}
                            <div className="teacher-correction-footer">

                                <p>
                                    {incompleteStudents.length > 0
                                        ? `${incompleteStudents.length} student(s) still need scores.`
                                        : changedRows.length > 0
                                            ? `${changedRows.length} change(s) not saved yet.`
                                            : "All student scores are complete."}
                                </p>

                                <div>
                                    <button
                                        className="teacher-correction-save-btn"
                                        onClick={handleSave}
                                        disabled={!editable || saving}
                                    >
                                        <Save size={16} />
                                        {saving ? "Saving..." : "Save Corrections"}
                                    </button>

                                    <button
                                        className="teacher-resubmit-btn"
                                        onClick={handleResubmit}
                                        disabled={
                                            !editable ||
                                            saving ||
                                            incompleteStudents.length > 0
                                        }
                                    >
                                        <RefreshCw size={16} />
                                        Resubmit Results
                                    </button>
                                </div>

                            </div>

                        </div>
                    </>
                )}

            </div>
        </TeacherLayout>
    );
}

export default CorrectRejectedResults;