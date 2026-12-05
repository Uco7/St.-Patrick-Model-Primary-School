import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    CheckCircle,
    Clock,
    Eye,
    Pencil,
    Save,
    Search,
    Send,
    Users,
    X
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    capitalize,
    describeSave,
    getApiMessage,
    getAssignedClasses,
    getClassResultsOverview,
    getGrade,
    getPeriodId,
    getPeriodLabel,
    isCurrentPeriod,
    resubmitReportCard,
    saveScoreRows,
    submitResults
} from "../../services/teacher/teacherService";

import { fetchTeacherPeriodsThunk } from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortalExtras.css";

const CA_MAX = 40;
const EXAM_MAX = 60;

// Statuses a teacher can still edit and send back to the admin.
const EDITABLE_STATUSES = ["submitted", "rejected"];

// Statuses that become editable only while the admin has rejected the
// student's report card and the teacher has not yet sent corrections back.
const REVIEWED_STATUSES = ["approved", "published"];

const STATUS_LABELS = {
    draft: "Not submitted",
    not_started: "No scores yet",
    submitted: "Awaiting review",
    approved: "Approved",
    rejected: "Rejected",
    published: "Published"
};

const statusLabel = (status) => STATUS_LABELS[status] || capitalize(status);
const statusClass = (status) => (status === "not_started" ? "draft" : status);

const toInput = (value) =>
    value === null || value === undefined ? "" : String(Number(value));

const isBlank = (value) => String(value ?? "").trim() === "";

const isValidScore = (value, max) => {
    if (isBlank(value)) return false;

    const number = Number(value);

    return Number.isFinite(number) && number >= 0 && number <= max;
};

const ordinal = (number) => {
    const n = Number(number);
    const lastTwo = n % 100;

    if (lastTwo >= 11 && lastTwo <= 13) return `${n}th`;

    switch (n % 10) {
        case 1:
            return `${n}st`;
        case 2:
            return `${n}nd`;
        case 3:
            return `${n}rd`;
        default:
            return `${n}th`;
    }
};

const showScore = (value) =>
    value === null || value === undefined ? "-" : Number(value);

const filterRowStyle = {
    display: "flex",
    gap: "12px",
    flexWrap: "wrap",
    margin: "0 0 16px"
};

const overlayStyle = {
    position: "fixed",
    inset: 0,
    background: "rgba(0, 0, 0, 0.45)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "16px",
    zIndex: 1000
};

const dialogStyle = {
    background: "#fff",
    borderRadius: "14px",
    width: "100%",
    maxWidth: "960px",
    maxHeight: "90vh",
    overflowY: "auto",
    padding: "22px"
};

const summaryGridStyle = {
    display: "grid",
    gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
    gap: "12px",
    margin: "16px 0"
};

const summaryBoxStyle = {
    padding: "12px 14px",
    borderRadius: "10px",
    background: "rgba(0, 0, 0, 0.04)"
};

const scoreInputStyle = { width: "78px", padding: "6px 8px" };

function ResultSubmissions() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const teacher = useSelector((state) => state.teacherPortal.teacher);
    const periods = useSelector((state) => state.teacherPortal.periods);

    const classes = useMemo(() => getAssignedClasses(teacher), [teacher]);

    const periodList = useMemo(
        () =>
            Array.isArray(periods) ? periods : periods?.periods || [],
        [periods]
    );

    // What the teacher picked. Until they pick, the first class and the
    // current academic period are used (derived, so no effect is needed).
    const [selectedClassId, setSelectedClassId] = useState("");
    const [selectedPeriodId, setSelectedPeriodId] = useState("");

    const classId =
        selectedClassId || (classes[0] ? String(classes[0].class_id) : "");

    const defaultPeriod = periodList.find(isCurrentPeriod) || periodList[0];

    const periodId =
        selectedPeriodId ||
        (defaultPeriod ? String(getPeriodId(defaultPeriod)) : "");

    const [overview, setOverview] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [message, setMessage] = useState(null);

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedStatus, setSelectedStatus] = useState("all");
    const [selectedId, setSelectedId] = useState(null);
    const [submittingId, setSubmittingId] = useState(null);

    // Unsaved score edits inside the student window.
    const [edits, setEdits] = useState({});
    const [savingKey, setSavingKey] = useState(null);
    const [correctionBusy, setCorrectionBusy] = useState(false);

    // A different student starts with no unsaved edits.
    const [editsFor, setEditsFor] = useState(selectedId);

    if (editsFor !== selectedId) {
        setEditsFor(selectedId);
        setEdits({});
    }

    // Load the academic periods once.
    useEffect(() => {
        dispatch(fetchTeacherPeriodsThunk());
    }, [dispatch]);

    // Load the student overview whenever the class or period changes.
    useEffect(() => {
        if (!classId || !periodId) return undefined;

        let cancelled = false;

        (async () => {
            setLoading(true);
            setError("");
            setSelectedId(null);

            try {
                const data = await getClassResultsOverview({
                    class_id: classId,
                    academic_period_id: periodId
                });

                if (!cancelled) setOverview(data);
            } catch (requestError) {
                if (!cancelled) {
                    setOverview(null);
                    setError(
                        getApiMessage(
                            requestError,
                            "Could not load the class results."
                        )
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        })();

        return () => {
            cancelled = true;
        };
    }, [classId, periodId]);

    // Close the details window with the Escape key.
    useEffect(() => {
        if (selectedId === null) return undefined;

        const onKeyDown = (event) => {
            if (event.key === "Escape") setSelectedId(null);
        };

        window.addEventListener("keydown", onKeyDown);

        return () => window.removeEventListener("keydown", onKeyDown);
    }, [selectedId]);

    const students = useMemo(() => overview?.students || [], [overview]);
    const mySubjects = overview?.my_subjects || [];

    const filteredStudents = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();

        return students.filter((student) => {
            const matchesSearch =
                !term ||
                String(student.full_name || "").toLowerCase().includes(term) ||
                String(student.admission_number || "")
                    .toLowerCase()
                    .includes(term);

            const matchesStatus =
                selectedStatus === "all" || student.status === selectedStatus;

            return matchesSearch && matchesStatus;
        });
    }, [students, searchTerm, selectedStatus]);

    const countByStatus = (...values) =>
        students.filter((student) => values.includes(student.status)).length;

    const selectedStudent =
        students.find(
            (student) => String(student.student_id) === String(selectedId)
        ) || null;

    // The admin rejected this student's report card and the corrections
    // have not been sent back yet.
    const isCorrectionOpen = (student) =>
        Boolean(student?.report_card_rejected) &&
        !student?.report_card_resubmitted;

    const isEditable = (subject, student) =>
        subject.is_mine &&
        !subject.scores_hidden &&
        !subject.admin_uploaded &&
        (EDITABLE_STATUSES.includes(subject.status) ||
            (isCorrectionOpen(student) &&
                REVIEWED_STATUSES.includes(subject.status)));

    // Subjects resubmitted one by one through the normal submit endpoint.
    const editableSubjects = selectedStudent
        ? selectedStudent.subjects.filter(
            (subject) =>
                isEditable(subject, selectedStudent) &&
                EDITABLE_STATUSES.includes(subject.status)
        )
        : [];

    const canSendCorrections =
        Boolean(selectedStudent) &&
        isCorrectionOpen(selectedStudent) &&
        selectedStudent.subjects.some((subject) =>
            isEditable(subject, selectedStudent)
        );

    const rejectionNotes = selectedStudent
        ? [
            ...(selectedStudent.report_card_rejected
                ? [
                    {
                        title: "Report card rejected",
                        text: selectedStudent.report_card_admin_comment
                    }
                ]
                : []),
            ...selectedStudent.subjects
                .filter((subject) => subject.status === "rejected")
                .map((subject) => ({
                    title: `${subject.subject_name} was rejected`,
                    text: subject.admin_comment
                }))
        ]
        : [];

    const uploadPath = (studentId) =>
        `/teacher/upload-results?class_id=${classId}` +
        `&academic_period_id=${periodId}` +
        (studentId ? `&student_id=${studentId}` : "");

    const reload = async () => {
        try {
            setOverview(
                await getClassResultsOverview({
                    class_id: classId,
                    academic_period_id: periodId
                })
            );
        } catch {
            // The next full load will show any error.
        }
    };

    // ---- inline score editing (student window) ----

    const editKey = (student, subject) =>
        `${student.student_id}:${subject.subject_id}`;

    const getEdit = (student, subject) =>
        edits[editKey(student, subject)] ?? {
            ca: toInput(subject.ca_score),
            exam: toInput(subject.exam_score)
        };

    const setEdit = (student, subject, field, value) => {
        const current = getEdit(student, subject);

        setEdits((existing) => ({
            ...existing,
            [editKey(student, subject)]: { ...current, [field]: value }
        }));
    };

    const isDirty = (student, subject) => {
        const edit = getEdit(student, subject);

        return (
            edit.ca !== toInput(subject.ca_score) ||
            edit.exam !== toInput(subject.exam_score)
        );
    };

    const openStudent = (studentId) => {
        setMessage(null);
        setSelectedId(studentId);
    };

    const handleSaveRow = async (student, subject) => {
        const edit = getEdit(student, subject);

        if (
            !isValidScore(edit.ca, CA_MAX) ||
            !isValidScore(edit.exam, EXAM_MAX)
        ) {
            setMessage({
                type: "error",
                text: `Enter a CA score from 0 to ${CA_MAX} and an exam score from 0 to ${EXAM_MAX}.`
            });
            return;
        }

        const key = editKey(student, subject);

        setSavingKey(key);
        setMessage(null);

        try {
            const outcome = await saveScoreRows({
                rows: [
                    {
                        student_id: student.student_id,
                        full_name: student.full_name,
                        result_id: subject.result_id ?? null,
                        ca_score: edit.ca,
                        exam_score: edit.exam
                    }
                ],
                class_subject_id: subject.class_subject_id,
                academic_period_id: Number(periodId)
            });

            setMessage(describeSave(outcome));

            if (outcome.failed.length === 0) {
                setEdits((existing) => {
                    const rest = { ...existing };
                    delete rest[key];

                    return rest;
                });

                await reload();
            }
        } catch (requestError) {
            setMessage({
                type: "error",
                text: getApiMessage(requestError, "Could not save the scores.")
            });
        } finally {
            setSavingKey(null);
        }
    };

    // ---- submit / resubmit a whole subject for admin review ----

    const handleSubmit = async (subject, { checkStudent } = {}) => {
        if (checkStudent && isDirty(checkStudent, subject)) {
            setMessage({
                type: "error",
                text: `Save your changes to ${subject.subject_name} before resubmitting.`
            });
            return;
        }

        const resubmitting = EDITABLE_STATUSES.includes(subject.status);

        const confirmed = window.confirm(
            resubmitting
                ? `Resubmit ${subject.subject_name} results for admin approval?`
                : `Submit ${subject.subject_name} results for admin review?`
        );

        if (!confirmed) return;

        setSubmittingId(subject.class_subject_id);
        setMessage(null);

        try {
            await submitResults({
                class_subject_id: subject.class_subject_id,
                academic_period_id: Number(periodId)
            });

            setMessage({
                type: "success",
                text: `${subject.subject_name} results ${resubmitting ? "resubmitted" : "submitted"} for review.`
            });

            await reload();
        } catch (requestError) {
            setMessage({
                type: "error",
                text: getApiMessage(
                    requestError,
                    "Could not submit the results."
                )
            });
        } finally {
            setSubmittingId(null);
        }
    };

    // ---- send corrections for a rejected report card back to the admin ----

    const handleResubmitReportCard = async (student) => {
        const hasUnsaved = student.subjects.some(
            (subject) =>
                isEditable(subject, student) && isDirty(student, subject)
        );

        if (hasUnsaved) {
            setMessage({
                type: "error",
                text: "Save your changes before sending the corrections."
            });
            return;
        }

        const confirmed = window.confirm(
            `Send ${student.full_name}'s corrected results back to the administrator?`
        );

        if (!confirmed) return;

        setCorrectionBusy(true);
        setMessage(null);

        try {
            await resubmitReportCard({
                student_id: student.student_id,
                academic_period_id: Number(periodId)
            });

            setMessage({
                type: "success",
                text: `${student.full_name}'s corrections were sent for admin review.`
            });

            await reload();
        } catch (requestError) {
            setMessage({
                type: "error",
                text: getApiMessage(
                    requestError,
                    "Could not send the corrections."
                )
            });
        } finally {
            setCorrectionBusy(false);
        }
    };

    // The buttons a teacher gets for one of their own subjects.
    const renderSubjectAction = (subject, { inPanel = false, studentId } = {}) => {
        if (!subject.is_mine) return null;

        const status = subject.status;
        const busy = submittingId === subject.class_subject_id;

        if (status === "draft") {
            return (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {inPanel && (
                        <button
                            type="button"
                            className="teacher-submit-btn"
                            disabled={busy || !subject.is_complete}
                            onClick={() => handleSubmit(subject)}
                        >
                            <Send size={15} />
                            {busy
                                ? "Submitting..."
                                : subject.is_complete
                                    ? "Submit"
                                    : "Complete scores first"}
                        </button>
                    )}

                    <button
                        type="button"
                        className="teacher-view-btn"
                        onClick={() => navigate(uploadPath(studentId))}
                    >
                        <Pencil size={15} />
                        Upload scores
                    </button>
                </div>
            );
        }

        if (status === "not_started") {
            return (
                <button
                    type="button"
                    className="teacher-view-btn"
                    onClick={() => navigate(uploadPath(studentId))}
                >
                    <Pencil size={15} />
                    Upload scores
                </button>
            );
        }

        if (EDITABLE_STATUSES.includes(status)) {
            return (
                <div style={{ display: "flex", gap: "8px", flexWrap: "wrap" }}>
                    {inPanel && (
                        <button
                            type="button"
                            className="teacher-submit-btn"
                            disabled={busy || !subject.is_complete}
                            onClick={() => handleSubmit(subject)}
                        >
                            <Send size={15} />
                            {busy ? "Submitting..." : "Resubmit"}
                        </button>
                    )}

                    {subject.submission_id && (
                        <button
                            type="button"
                            className="teacher-view-btn"
                            onClick={() =>
                                navigate(
                                    `/teacher/result-submissions/${subject.submission_id}`
                                )
                            }
                        >
                            <Pencil size={15} />
                            {status === "rejected" ? "Correct all" : "Edit all"}
                        </button>
                    )}
                </div>
            );
        }

        if (!subject.submission_id) return null;

        return (
            <button
                type="button"
                className="teacher-view-btn"
                onClick={() =>
                    navigate(
                        `/teacher/result-submissions/${subject.submission_id}`
                    )
                }
            >
                <Eye size={15} />
                View
            </button>
        );
    };

    return (
        <TeacherLayout>
            <div className="teacher-page">

                <div className="teacher-page-heading">
                    <div>
                        <h2>Result Submissions</h2>
                        <p>
                            See each student's results across every subject,
                            edit submitted or rejected scores, and resubmit
                            them for admin approval.
                        </p>
                    </div>
                </div>

                {message && !selectedStudent && (
                    <div
                        className={`teacher-message ${message.type}`}
                        role={message.type === "success" ? "status" : "alert"}
                    >
                        {message.text}
                    </div>
                )}

                {error && (
                    <div className="teacher-message error" role="alert">
                        {error}
                    </div>
                )}

                {/* Statistics */}
                <div className="teacher-stats-grid">

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon purple">
                            <Users size={23} />
                        </div>
                        <div>
                            <p>Total Students</p>
                            <h3>{students.length}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon blue">
                            <Clock size={23} />
                        </div>
                        <div>
                            <p>Awaiting Review</p>
                            <h3>{countByStatus("submitted")}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon green">
                            <CheckCircle size={23} />
                        </div>
                        <div>
                            <p>Approved / Published</p>
                            <h3>{countByStatus("approved", "published")}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon orange">
                            <AlertCircle size={23} />
                        </div>
                        <div>
                            <p>Rejected</p>
                            <h3>{countByStatus("rejected")}</h3>
                        </div>
                    </div>

                </div>

                {/* My subjects */}
                {mySubjects.length > 0 && (
                    <div className="teacher-panel">

                        <div className="teacher-panel-header">
                            <div>
                                <h3>My Subjects</h3>
                                <p>
                                    Submit, edit or resubmit the subjects you
                                    teach in this class.
                                </p>
                            </div>
                        </div>

                        <div className="teacher-table-wrapper">
                            <table className="teacher-table">
                                <thead>
                                    <tr>
                                        <th>Subject</th>
                                        <th>Scores uploaded</th>
                                        <th>Status</th>
                                        <th>Admin comment</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {mySubjects.map((subject) => (
                                        <tr key={subject.class_subject_id}>
                                            <td>{subject.subject_name}</td>
                                            <td>
                                                {subject.results_count} /{" "}
                                                {subject.total_students}
                                            </td>
                                            <td>
                                                <span
                                                    className={`teacher-submission-status ${statusClass(subject.status)}`}
                                                >
                                                    {statusLabel(subject.status)}
                                                </span>
                                            </td>
                                            <td>{subject.admin_comment || "-"}</td>
                                            <td>
                                                {renderSubjectAction(subject, {
                                                    inPanel: true
                                                })}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>

                    </div>
                )}

                {/* Students */}
                <div className="teacher-panel">

                    <div className="teacher-panel-header">
                        <div>
                            <h3>Students</h3>
                            <p>
                                Click View to see every subject, the total,
                                average and position for a student.
                            </p>
                        </div>
                    </div>

                    <div style={filterRowStyle}>
                        <select
                            value={classId}
                            onChange={(event) =>
                                setSelectedClassId(event.target.value)
                            }
                            aria-label="Class"
                        >
                            {classes.length === 0 && (
                                <option value="">No assigned class</option>
                            )}
                            {classes.map((item) => (
                                <option key={item.class_id} value={item.class_id}>
                                    {item.class_name}
                                </option>
                            ))}
                        </select>

                        <select
                            value={periodId}
                            onChange={(event) =>
                                setSelectedPeriodId(event.target.value)
                            }
                            aria-label="Academic period"
                        >
                            {periodList.length === 0 && (
                                <option value="">Loading periods...</option>
                            )}
                            {periodList.map((period) => (
                                <option
                                    key={getPeriodId(period)}
                                    value={getPeriodId(period)}
                                >
                                    {getPeriodLabel(period)}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="teacher-table-controls">

                        <div className="teacher-search-box">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search student name or admission number..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>

                        <select
                            value={selectedStatus}
                            onChange={(event) =>
                                setSelectedStatus(event.target.value)
                            }
                        >
                            <option value="all">All Statuses</option>
                            <option value="draft">Not submitted</option>
                            <option value="submitted">Awaiting review</option>
                            <option value="approved">Approved</option>
                            <option value="published">Published</option>
                            <option value="rejected">Rejected</option>
                        </select>

                    </div>

                    <div className="teacher-table-wrapper">
                        <table className="teacher-table">
                            <thead>
                                <tr>
                                    <th>S/N</th>
                                    <th>Student Name</th>
                                    <th>Class</th>
                                    <th>Admission Number</th>
                                    <th>Status</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan="6" className="teacher-empty-state">
                                            Loading students...
                                        </td>
                                    </tr>
                                )}

                                {!loading && filteredStudents.length === 0 && (
                                    <tr>
                                        <td colSpan="6" className="teacher-empty-state">
                                            {classes.length === 0
                                                ? "You have no assigned class."
                                                : "No students found."}
                                        </td>
                                    </tr>
                                )}

                                {!loading &&
                                    filteredStudents.map((student, index) => (
                                        <tr key={student.student_id}>
                                            <td>{index + 1}</td>
                                            <td>{student.full_name}</td>
                                            <td>{student.class_name}</td>
                                            <td>{student.admission_number}</td>
                                            <td>
                                                <span
                                                    className={`teacher-submission-status ${statusClass(student.status)}`}
                                                >
                                                    {statusLabel(student.status)}
                                                </span>
                                            </td>
                                            <td>
                                                <button
                                                    type="button"
                                                    className="teacher-view-btn"
                                                    onClick={() =>
                                                        openStudent(student.student_id)
                                                    }
                                                >
                                                    <Eye size={15} />
                                                    View
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>

                </div>

            </div>

            {/* Student result overview */}
            {selectedStudent && (
                <div
                    style={overlayStyle}
                    role="presentation"
                    onClick={() => setSelectedId(null)}
                >
                    <div
                        style={dialogStyle}
                        role="dialog"
                        aria-modal="true"
                        aria-label={`${selectedStudent.full_name} results`}
                        onClick={(event) => event.stopPropagation()}
                    >

                        <div
                            style={{
                                display: "flex",
                                justifyContent: "space-between",
                                alignItems: "flex-start",
                                gap: "12px"
                            }}
                        >
                            <div>
                                <h3 style={{ margin: 0 }}>
                                    {selectedStudent.full_name}
                                </h3>
                                <p style={{ margin: "4px 0 0" }}>
                                    {selectedStudent.admission_number} ·{" "}
                                    {selectedStudent.class_name} ·{" "}
                                    {getPeriodLabel(
                                        periodList.find(
                                            (period) =>
                                                String(getPeriodId(period)) ===
                                                String(periodId)
                                        )
                                    )}
                                </p>
                                <span
                                    className={`teacher-submission-status ${statusClass(selectedStudent.status)}`}
                                    style={{ display: "inline-block", marginTop: "8px" }}
                                >
                                    {statusLabel(selectedStudent.status)}
                                </span>
                            </div>

                            <button
                                type="button"
                                className="teacher-back-btn"
                                onClick={() => setSelectedId(null)}
                                aria-label="Close"
                            >
                                <X size={17} />
                                Close
                            </button>
                        </div>

                        {message && (
                            <div
                                className={`teacher-message ${message.type}`}
                                style={{ marginTop: "16px" }}
                                role={message.type === "success" ? "status" : "alert"}
                            >
                                {message.text}
                            </div>
                        )}

                        {rejectionNotes.map((note) => (
                            <div
                                key={note.title}
                                className="teacher-correction-warning"
                                style={{ marginTop: "16px" }}
                            >
                                <AlertCircle size={21} />
                                <div>
                                    <strong>{note.title}</strong>
                                    <p>{note.text || "The administrator gave no reason."}</p>
                                </div>
                            </div>
                        ))}

                        {selectedStudent.report_card_rejected &&
                            selectedStudent.report_card_resubmitted && (
                                <div
                                    className="teacher-message success"
                                    style={{ marginTop: "16px" }}
                                    role="status"
                                >
                                    Corrections sent. Waiting for the
                                    administrator to review them.
                                </div>
                            )}

                        <div style={summaryGridStyle}>
                            <div style={summaryBoxStyle}>
                                <small>Subjects scored</small>
                                <h3 style={{ margin: "4px 0 0" }}>
                                    {selectedStudent.subjects_scored} /{" "}
                                    {selectedStudent.total_subjects}
                                </h3>
                            </div>

                            <div style={summaryBoxStyle}>
                                <small>Total score</small>
                                <h3 style={{ margin: "4px 0 0" }}>
                                    {selectedStudent.total_obtained}
                                    <small>
                                        {" "}
                                        / {selectedStudent.subjects_scored * 100}
                                    </small>
                                </h3>
                            </div>

                            <div style={summaryBoxStyle}>
                                <small>Average</small>
                                <h3 style={{ margin: "4px 0 0" }}>
                                    {selectedStudent.average ?? "-"}
                                    {selectedStudent.average !== null && "%"}
                                </h3>
                            </div>

                            <div style={summaryBoxStyle}>
                                <small>Position</small>
                                <h3
                                    style={{ margin: "4px 0 0" }}
                                    title="Shown once every subject is approved"
                                >
                                    {selectedStudent.position
                                        ? `${ordinal(selectedStudent.position)} of ${students.length}`
                                        : "Pending"}
                                </h3>
                            </div>
                        </div>

                        <div className="teacher-table-wrapper">
                            <table className="teacher-table teacher-results-table">
                                <thead>
                                    <tr>
                                        <th>Subject</th>
                                        <th>CA ({CA_MAX})</th>
                                        <th>Exam ({EXAM_MAX})</th>
                                        <th>Total (100)</th>
                                        <th>Grade</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {selectedStudent.subjects.length === 0 && (
                                        <tr>
                                            <td colSpan="7" className="teacher-empty-state">
                                                This class has no subjects yet.
                                            </td>
                                        </tr>
                                    )}

                                    {selectedStudent.subjects.map((subject) => {
                                        const editable = isEditable(
                                            subject,
                                            selectedStudent
                                        );
                                        const key = editKey(selectedStudent, subject);
                                        const edit = getEdit(selectedStudent, subject);

                                        const editedTotal =
                                            isValidScore(edit.ca, CA_MAX) &&
                                            isValidScore(edit.exam, EXAM_MAX)
                                                ? Number(
                                                    (
                                                        Number(edit.ca) +
                                                        Number(edit.exam)
                                                    ).toFixed(2)
                                                )
                                                : null;

                                        const total = editable
                                            ? editedTotal
                                            : subject.total_score;

                                        return (
                                            <tr key={subject.subject_id}>
                                                <td>
                                                    {subject.subject_name}
                                                    {subject.teacher_name && (
                                                        <>
                                                            <br />
                                                            <small>{subject.teacher_name}</small>
                                                        </>
                                                    )}
                                                </td>

                                                <td>
                                                    {editable ? (
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={CA_MAX}
                                                            step="0.01"
                                                            style={scoreInputStyle}
                                                            value={edit.ca}
                                                            disabled={savingKey === key}
                                                            onChange={(event) =>
                                                                setEdit(
                                                                    selectedStudent,
                                                                    subject,
                                                                    "ca",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />
                                                    ) : subject.scores_hidden ? (
                                                        "Hidden"
                                                    ) : (
                                                        showScore(subject.ca_score)
                                                    )}
                                                </td>

                                                <td>
                                                    {editable ? (
                                                        <input
                                                            type="number"
                                                            min="0"
                                                            max={EXAM_MAX}
                                                            step="0.01"
                                                            style={scoreInputStyle}
                                                            value={edit.exam}
                                                            disabled={savingKey === key}
                                                            onChange={(event) =>
                                                                setEdit(
                                                                    selectedStudent,
                                                                    subject,
                                                                    "exam",
                                                                    event.target.value
                                                                )
                                                            }
                                                        />
                                                    ) : subject.scores_hidden ? (
                                                        "Hidden"
                                                    ) : (
                                                        showScore(subject.exam_score)
                                                    )}
                                                </td>

                                                <td>
                                                    <strong>{showScore(total)}</strong>
                                                </td>

                                                <td>
                                                    {total !== null && total !== undefined && (
                                                        <span
                                                            className={`teacher-grade-badge grade-${getGrade(total).toLowerCase()}`}
                                                        >
                                                            {getGrade(total)}
                                                        </span>
                                                    )}
                                                </td>

                                                <td>
                                                    <span
                                                        className={`teacher-submission-status ${statusClass(subject.status)}`}
                                                    >
                                                        {statusLabel(subject.status)}
                                                    </span>
                                                </td>

                                                <td>
                                                    {editable ? (
                                                        <button
                                                            type="button"
                                                            className="teacher-view-btn"
                                                            disabled={
                                                                savingKey !== null ||
                                                                !isDirty(selectedStudent, subject)
                                                            }
                                                            onClick={() =>
                                                                handleSaveRow(
                                                                    selectedStudent,
                                                                    subject
                                                                )
                                                            }
                                                        >
                                                            <Save size={15} />
                                                            {savingKey === key ? "Saving..." : "Save"}
                                                        </button>
                                                    ) : (
                                                        <>
                                                            {subject.is_mine &&
                                                                subject.admin_uploaded && (
                                                                    <small
                                                                        style={{
                                                                            display: "block",
                                                                            marginBottom: "6px"
                                                                        }}
                                                                    >
                                                                        Uploaded by the administrator
                                                                    </small>
                                                                )}

                                                            {renderSubjectAction(subject, {
                                                                studentId: selectedStudent.student_id
                                                            })}
                                                        </>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>

                        {editableSubjects.length > 0 && (
                            <div style={{ marginTop: "16px" }}>
                                <p style={{ margin: "0 0 10px", fontSize: "0.9rem" }}>
                                    Save a student's scores first, then resubmit
                                    the subject so the administrator can approve
                                    and publish it.
                                </p>

                                <div
                                    style={{
                                        display: "flex",
                                        gap: "12px",
                                        flexWrap: "wrap"
                                    }}
                                >
                                    {editableSubjects.map((subject) => (
                                        <button
                                            key={subject.subject_id}
                                            type="button"
                                            className="teacher-submit-btn"
                                            disabled={
                                                submittingId === subject.class_subject_id ||
                                                savingKey !== null
                                            }
                                            onClick={() =>
                                                handleSubmit(subject, {
                                                    checkStudent: selectedStudent
                                                })
                                            }
                                        >
                                            <Send size={15} />
                                            {submittingId === subject.class_subject_id
                                                ? "Submitting..."
                                                : `Resubmit ${subject.subject_name}`}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        )}

                        {canSendCorrections && (
                            <div style={{ marginTop: "16px" }}>
                                <p style={{ margin: "0 0 10px", fontSize: "0.9rem" }}>
                                    The administrator rejected this report card.
                                    Correct your subject scores, save each row,
                                    then send the corrections back for review.
                                </p>

                                <button
                                    type="button"
                                    className="teacher-submit-btn"
                                    disabled={correctionBusy || savingKey !== null}
                                    onClick={() =>
                                        handleResubmitReportCard(selectedStudent)
                                    }
                                >
                                    <Send size={15} />
                                    {correctionBusy
                                        ? "Sending..."
                                        : "Submit corrections"}
                                </button>
                            </div>
                        )}

                        <p style={{ marginTop: "12px", fontSize: "0.85rem" }}>
                            Scores for subjects taught by other teachers appear
                            once the administrator approves them. The position
                            appears when every subject is approved.
                        </p>

                    </div>
                </div>
            )}
        </TeacherLayout>
    );
}

export default ResultSubmissions;