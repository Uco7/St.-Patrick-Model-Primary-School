import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useSearchParams } from "react-router-dom";
import {
    ArrowLeft,
    BookOpen,
    CalendarDays,
    FileText,
    GraduationCap,
    Printer,
    RotateCcw,
    Send,
    Upload
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";
import {
    getApiMessage,
    getAssignedClasses,
    getAssignedSubjects,
    getClassApprovedResults,
    getGrade,
    getPeriodId,
    getSubjectResults,
    isCurrentPeriod,
    saveScoreRows,
    submitResults
} from "../../services/teacher/teacherService";
import {
    fetchMySubmissionsThunk,
    fetchTeacherPeriodsThunk
} from "../../features/teachers/teacherPortalSlice";
import "../../styles/teacherPortalExtras.css";
import "../../styles/results.css";

const toInput = (value) =>
    value === null || value === undefined || value === ""
        ? ""
        : String(Number(value));
const scoreKey = (studentId, classSubjectId) =>
    `${studentId}:${classSubjectId}`;
const formatNumber = (value) =>
    Number.isInteger(value) ? String(value) : value.toFixed(2);

function UploadResults() {
    const dispatch = useDispatch();
    const [searchParams] = useSearchParams();
    const teacher = useSelector((state) => state.teacherPortal.teacher);
    const periods = useSelector((state) => state.teacherPortal.periods);
    const periodsError = useSelector((state) => state.teacherPortal.periodsError);
    const submissions = useSelector((state) => state.teacherPortal.submissions);

    const classes = useMemo(() => getAssignedClasses(teacher), [teacher]);
    const assignedSubjects = useMemo(
        () => getAssignedSubjects(teacher),
        [teacher]
    );

    // What the teacher picked. Until they pick something, the defaults
    // below (first class, requested or current period, requested student)
    // are derived during render, so no effect has to copy them into state.
    const [pickedClassId, setPickedClassId] = useState(
        searchParams.get("class_id") || ""
    );
    const [pickedSession, setPickedSession] = useState("");
    const [pickedTerm, setPickedTerm] = useState("");
    // null = not chosen yet (the student from the URL is used, if any).
    const [pickedStudentId, setPickedStudentId] = useState(null);

    // Approved/published subject info, stored with the class and period
    // it was loaded for so stale data is never used.
    const [lockInfo, setLockInfo] = useState({ key: "", subjects: {} });

    const [students, setStudents] = useState([]);
    const [resultsBySubject, setResultsBySubject] = useState({});
    const [scores, setScores] = useState({});
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    const selectedClassId =
        pickedClassId || (classes[0] ? String(classes[0].class_id) : "");

    const academicSessions = useMemo(
        () => [...new Set(periods.map((period) => period.academic_year).filter(Boolean))],
        [periods]
    );

    // The period from the URL, otherwise the current one, otherwise the first.
    const defaultPeriod = useMemo(() => {
        if (!periods.length) return null;

        const requestedId = searchParams.get("academic_period_id");
        const requestedPeriod = periods.find(
            (period) => String(getPeriodId(period)) === String(requestedId)
        );

        return requestedPeriod || periods.find(isCurrentPeriod) || periods[0];
    }, [periods, searchParams]);

    const academicSession = pickedSession || defaultPeriod?.academic_year || "";

    const terms = useMemo(
        () => periods.filter((period) => period.academic_year === academicSession),
        [periods, academicSession]
    );

    const fallbackTerm =
        defaultPeriod && defaultPeriod.academic_year === academicSession
            ? defaultPeriod.term
            : (terms.find(isCurrentPeriod) || terms[0])?.term;

    const selectedTerm = terms.some((period) => period.term === pickedTerm)
        ? pickedTerm
        : fallbackTerm || "";

    const selectedPeriod = periods.find(
        (period) =>
            period.academic_year === academicSession && period.term === selectedTerm
    );
    const academicPeriodId = selectedPeriod ? getPeriodId(selectedPeriod) : "";
    const selectedClass = classes.find(
        (item) => String(item.class_id) === selectedClassId
    );
    const classSubjects = useMemo(
        () => assignedSubjects.filter(
            (item) => String(item.class_id) === selectedClassId
        ),
        [assignedSubjects, selectedClassId]
    );

    const lockKey = `${selectedClassId}:${academicPeriodId}`;
    const lockReady =
        Boolean(selectedClassId && academicPeriodId) && lockInfo.key === lockKey;
    const lockedSubjects = lockReady ? lockInfo.subjects : {};

    // Clear the entry data whenever the class/period it belongs to changes
    // (or stops being ready). Done during render, not in an effect.
    const canLoad = Boolean(
        selectedClassId && academicPeriodId && lockReady && classSubjects.length
    );
    const entryKey = canLoad ? `${selectedClassId}:${academicPeriodId}` : "";
    const [prevEntryKey, setPrevEntryKey] = useState(entryKey);

    if (prevEntryKey !== entryKey) {
        setPrevEntryKey(entryKey);
        setStudents([]);
        setResultsBySubject({});
        setScores({});
        setLoading(entryKey !== "");
    }

    // The student chosen in the list, or the one named in the URL.
    const requestedStudentId = searchParams.get("student_id");
    const requestedStudentFound =
        Boolean(requestedStudentId) &&
        students.some(
            (student) =>
                String(student.id ?? student.student_id) === requestedStudentId
        );
    const selectedStudentId =
        pickedStudentId ?? (requestedStudentFound ? requestedStudentId : "");

    const resetEntry = () => {
        setPickedStudentId("");
        setScores({});
        setMessage(null);
    };

    useEffect(() => {
        dispatch(fetchTeacherPeriodsThunk());
        dispatch(fetchMySubmissionsThunk());
    }, [dispatch]);

    // Load which subjects are already approved or published.
    useEffect(() => {
        if (!selectedClassId || !academicPeriodId) return undefined;

        let cancelled = false;
        const key = `${selectedClassId}:${academicPeriodId}`;

        getClassApprovedResults({
            class_id: Number(selectedClassId),
            academic_period_id: Number(academicPeriodId)
        })
            .then((data) => {
                if (cancelled) return;
                setLockInfo({
                    key,
                    subjects: Object.fromEntries(
                        (data.subjects || []).map((subject) => [
                            String(subject.subject_id), subject.status
                        ])
                    )
                });
            })
            .catch(() => {
                if (!cancelled) setLockInfo({ key, subjects: {} });
            });

        return () => { cancelled = true; };
    }, [selectedClassId, academicPeriodId, reloadKey]);

    // Load the students and every assigned subject's scores.
    useEffect(() => {
        if (!canLoad) return undefined;

        let cancelled = false;

        const load = async () => {
            setLoading(true);

            try {
                const entries = await Promise.all(classSubjects.map(async (subject) => {
                    const rows = await getSubjectResults(
                        subject.class_subject_id,
                        academicPeriodId
                    );
                    return [String(subject.class_subject_id), rows.map((row) => ({
                        ...row,
                        ca_score: toInput(row.ca_score),
                        exam_score: toInput(row.exam_score)
                    }))];
                }));

                if (cancelled) return;

                const nextResults = Object.fromEntries(entries);
                const firstRows = entries[0]?.[1] || [];

                setResultsBySubject(nextResults);
                setStudents(firstRows.map((row) => ({
                    id: row.student_id,
                    full_name: row.full_name,
                    admission_number: row.admission_number
                })));
                setScores(Object.fromEntries(entries.flatMap(([subjectId, rows]) =>
                    rows.map((row) => [
                        scoreKey(row.student_id, subjectId),
                        { ca: row.ca_score, exam: row.exam_score }
                    ])
                )));
            } catch (error) {
                if (cancelled) return;

                setStudents([]);
                setResultsBySubject({});
                setScores({});
                setMessage({
                    type: "error",
                    text: getApiMessage(error, "Could not load the class results.")
                });
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => { cancelled = true; };
    }, [canLoad, selectedClassId, academicPeriodId, classSubjects, reloadKey]);

    const selectedStudent = students.find(
        (student) => String(student.id) === selectedStudentId
    );

    const getStudentScore = (studentId, subjectId) =>
        scores[scoreKey(studentId, subjectId)] || { ca: "", exam: "" };

    const updateScore = (subjectId, field, value) => {
        if (value !== "" && !/^\d+$/.test(value)) return;
        const max = field === "ca" ? 40 : 60;
        if (value !== "" && Number(value) > max) return;

        const key = scoreKey(selectedStudentId, subjectId);
        setScores((previous) => ({
            ...previous,
            [key]: { ...getStudentScore(selectedStudentId, subjectId), [field]: value }
        }));
        setMessage(null);
    };

    const getSubjectRow = (subject, studentId = selectedStudentId) =>
        (resultsBySubject[String(subject.class_subject_id)] || []).find(
            (row) => String(row.student_id) === String(studentId)
        );

    const getSubjectStatus = (subject) => {
        const rowStatus = resultsBySubject[String(subject.class_subject_id)]?.[0]
            ?.submission_status;
        const submission = submissions.find((item) =>
            Number(item.class_subject_id) === Number(subject.class_subject_id) &&
            Number(item.academic_period_id) === Number(academicPeriodId)
        );
        return rowStatus || submission?.status || lockedSubjects[String(subject.subject_id)] || "draft";
    };

    const isSubjectLocked = (subject, studentId = selectedStudentId) => {
        const status = String(getSubjectStatus(subject)).toLowerCase();

        if (status === "published") {
            // Allow a missing result only for a student enrolled after the
            // class subject was published. Existing scores remain read-only.
            return !studentId || Boolean(getSubjectRow(subject, studentId)?.result_id);
        }

        const ownSubmission = submissions.find((item) =>
            Number(item.class_subject_id) === Number(subject.class_subject_id) &&
            Number(item.academic_period_id) === Number(academicPeriodId)
        );

        if (["submitted", "approved"].includes(status)) {
            return !ownSubmission;
        }

        return Boolean(ownSubmission?.uploaded_by_admin_id);
    };

    const currentSummary = useMemo(() => {
        if (!selectedStudentId) return null;
        const completed = classSubjects.filter((subject) => {
            const value = scores[scoreKey(selectedStudentId, subject.class_subject_id)];
            return Boolean(value && value.ca !== "" && value.exam !== "");
        });
        const total = completed.reduce((sum, subject) => {
            const value = scores[scoreKey(selectedStudentId, subject.class_subject_id)];
            return sum + Number(value.ca) + Number(value.exam);
        }, 0);
        const isComplete = classSubjects.length > 0 && completed.length === classSubjects.length;
        return {
            completed: completed.length,
            total,
            average: completed.length ? total / completed.length : null,
            percentage: isComplete ? (total / (classSubjects.length * 100)) * 100 : null,
            isComplete
        };
    }, [selectedStudentId, classSubjects, scores]);

    const readySubjects = classSubjects.filter((subject) => {
        const status = getSubjectStatus(subject);
        const rows = resultsBySubject[String(subject.class_subject_id)] || [];
        const isLateEntryForPublishedSubject =
            String(status).toLowerCase() === "published" &&
            rows.some((row) =>
                row.result_id &&
                row.result_created_at &&
                row.submission_published_at &&
                new Date(row.result_created_at) > new Date(row.submission_published_at)
            );
        const canSubmit =
            ["draft", "rejected"].includes(String(status).toLowerCase()) ||
            isLateEntryForPublishedSubject;

        return rows.length > 0 && rows.every(
            (row) => row.ca_score !== "" && row.exam_score !== ""
        ) && canSubmit;
    });

    const handleSaveStudent = async () => {
        if (!selectedStudent) return;
        const editableSubjects = classSubjects.filter((subject) => !isSubjectLocked(subject, selectedStudent.id));

        for (const subject of editableSubjects) {
            const score = getStudentScore(selectedStudent.id, subject.class_subject_id);
            if (score.ca === "" || score.exam === "") {
                setMessage({
                    type: "error",
                    text: `Enter both CA and Examination scores for ${subject.subject_name}.`
                });
                return;
            }
        }

        const changed = editableSubjects.filter((subject) => {
            const score = getStudentScore(selectedStudent.id, subject.class_subject_id);
            const original = getSubjectRow(subject);
            return !original || original.ca_score !== score.ca || original.exam_score !== score.exam;
        });

        if (!changed.length) {
            setMessage({ type: "info", text: "No changes to save." });
            return;
        }

        setSaving(true);
        setMessage(null);
        const outcomes = await Promise.all(changed.map((subject) => {
            const score = getStudentScore(selectedStudent.id, subject.class_subject_id);
            const original = getSubjectRow(subject);
            return saveScoreRows({
                class_subject_id: Number(subject.class_subject_id),
                academic_period_id: Number(academicPeriodId),
                rows: [{
                    ...selectedStudent,
                    student_id: selectedStudent.id,
                    result_id: original?.result_id,
                    ca_score: score.ca,
                    exam_score: score.exam
                }]
            });
        }));
        const saved = outcomes.reduce((sum, result) => sum + result.saved, 0);
        const failed = outcomes.flatMap((result) => result.failed);

        setMessage(failed.length
            ? { type: "error", text: `${saved} subject result(s) saved; ${failed.length} failed. ${failed[0].name}: ${failed[0].message}` }
            : { type: "success", text: `${saved} subject result(s) saved successfully.` }
        );
        setSaving(false);
        setReloadKey((key) => key + 1);
        dispatch(fetchMySubmissionsThunk({ force: true }));
    };

    const handleSubmitReady = async () => {
        if (!readySubjects.length) {
            setMessage({
                type: "info",
                text: "Complete and save every student's scores for a subject before submitting it for review."
            });
            return;
        }
        if (!window.confirm(`Submit ${readySubjects.length} complete subject result(s) for admin review?`)) return;

        setSubmitting(true);
        setMessage(null);
        const outcomes = await Promise.allSettled(readySubjects.map((subject) =>
            submitResults({
                class_subject_id: Number(subject.class_subject_id),
                academic_period_id: Number(academicPeriodId)
            })
        ));
        const succeeded = outcomes.filter((item) => item.status === "fulfilled").length;
        const failed = outcomes.filter((item) => item.status === "rejected");
        setMessage(failed.length
            ? { type: "error", text: `${succeeded} subject(s) submitted; ${failed.length} failed. ${getApiMessage(failed[0].reason, "Could not submit results.")}` }
            : { type: "success", text: `${succeeded} subject result(s) submitted for admin review.` }
        );
        setSubmitting(false);
        setReloadKey((key) => key + 1);
        dispatch(fetchMySubmissionsThunk({ force: true }));
    };

    const selectedEditableSubjects = classSubjects.filter((subject) => !isSubjectLocked(subject, selectedStudentId));

    return (
        <TeacherLayout>
            <div className="results-page">
                <div className="results-header results-no-print">
                    <div className="results-header-text">
                        <h2>Upload Student Results</h2>
                        <p>Enter all your assigned subject scores for one student at a time.</p>
                    </div>
                    <div className="results-header-icon"><FileText size={26} /></div>
                </div>

                {message && <div className={`results-message ${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</div>}
                {periodsError && <div className="results-message error" role="alert">{periodsError}</div>}

                <div className="results-filter-card results-no-print">
                    <div className="results-section-heading">
                        <CalendarDays size={22} />
                        <h3>Select Academic Period and Class</h3>
                    </div>
                    <div className="results-filter-grid">
                        <div className="results-form-group">
                            <label htmlFor="teacher-session">Academic Session</label>
                            <select id="teacher-session" value={academicSession} disabled={!periods.length || saving || submitting} onChange={(event) => {
                                setPickedSession(event.target.value);
                                setPickedTerm("");
                                resetEntry();
                            }}>
                                <option value="">Select Academic Session</option>
                                {academicSessions.map((session) => <option key={session} value={session}>{session}</option>)}
                            </select>
                        </div>
                        <div className="results-form-group">
                            <label htmlFor="teacher-term">Term</label>
                            <select id="teacher-term" value={selectedTerm} disabled={!academicSession || saving || submitting} onChange={(event) => {
                                setPickedTerm(event.target.value);
                                resetEntry();
                            }}>
                                <option value="">Select Term</option>
                                {terms.map((period) => <option key={getPeriodId(period)} value={period.term}>{period.term}{isCurrentPeriod(period) ? " (Active)" : ""}</option>)}
                            </select>
                        </div>
                        <div className="results-form-group">
                            <label htmlFor="teacher-class">Class / Stream</label>
                            <select id="teacher-class" value={selectedClassId} disabled={!classes.length || saving || submitting} onChange={(event) => {
                                setPickedClassId(event.target.value);
                                resetEntry();
                            }}>
                                <option value="">Select Class</option>
                                {classes.map((item) => <option key={item.class_id} value={item.class_id}>{item.class_name}</option>)}
                            </select>
                        </div>
                    </div>
                    {classes.length === 0 && <p className="results-hint">No classes are assigned to your teacher account.</p>}
                </div>

                {!selectedStudent && selectedClassId && academicPeriodId && (
                    <div className="results-student-card">
                        <div className="results-section-heading">
                            <GraduationCap size={23} />
                            <h3>Students in {selectedClass?.class_name}</h3>
                        </div>
                        <p className="results-hint">Select a student to enter scores for all subjects assigned to you in this class.</p>
                        {classSubjects.length === 0 && <p className="results-hint">No subjects are assigned to you in this class.</p>}
                        {loading && <p className="results-hint">Loading students and subject scores...</p>}
                        {!loading && students.length === 0 && classSubjects.length > 0 && !message && <p className="results-hint">No students found in this class.</p>}
                        {!loading && students.length > 0 && (
                            <div className="results-student-table-wrapper">
                                <table className="results-student-table">
                                    <thead><tr><th>S/N</th><th>Student Name</th><th>Admission Number</th><th>Action</th></tr></thead>
                                    <tbody>{students.map((student, index) => <tr key={student.id}>
                                        <td data-label="S/N">{index + 1}</td>
                                        <td data-label="Student" className="results-subject-cell">{student.full_name}</td>
                                        <td data-label="Admission No.">{student.admission_number}</td>
                                        <td className="results-action-cell"><button type="button" onClick={() => { setPickedStudentId(String(student.id)); setMessage(null); }}><BookOpen size={16} /> Enter Results</button></td>
                                    </tr>)}</tbody>
                                </table>
                            </div>
                        )}
                        <div className="results-validation-section results-no-print">
                            <p>{readySubjects.length} complete subject(s) are ready for admin review.</p>
                            <div className="results-validation-buttons">
                                <button type="button" onClick={handleSubmitReady} disabled={submitting || saving || readySubjects.length === 0}>
                                    <Send size={16} /> {submitting ? "Submitting..." : "Submit Complete Subjects for Review"}
                                </button>
                            </div>
                        </div>
                    </div>
                )}

                {selectedStudent && (
                    <div className="student-results-entry">
                        {classSubjects.length > 0 && selectedEditableSubjects.length === 0 && (
                            <div className="results-message error results-no-print" role="alert">
                                Existing results for this class are already submitted, approved, or published and are read-only. A newly registered student with no result can still be entered for a published subject.
                            </div>
                        )}
                        <div className="results-toolbar results-no-print">
                            <button type="button" className="results-back-button" onClick={() => setPickedStudentId("")} disabled={saving || submitting}>
                                <ArrowLeft size={18} /> Back to Students
                            </button>
                            <div className="results-toolbar-actions">
                                <button type="button" className="results-ghost-button" onClick={() => {
                                    setScores((previous) => {
                                        const next = { ...previous };
                                        classSubjects.forEach((subject) => {
                                            const row = getSubjectRow(subject);
                                            next[scoreKey(selectedStudent.id, subject.class_subject_id)] = {
                                                ca: row?.ca_score || "",
                                                exam: row?.exam_score || ""
                                            };
                                        });
                                        return next;
                                    });
                                    setMessage(null);
                                }} disabled={saving || submitting}>
                                    <RotateCcw size={16} /> Reset scores
                                </button>
                                <button type="button" className="results-ghost-button" onClick={() => window.print()}><Printer size={16} /> Print tally</button>
                            </div>
                        </div>

                        <div className="student-results-heading">
                            <GraduationCap size={35} />
                            <div><h3>{selectedStudent.full_name}</h3><p>Admission Number: {selectedStudent.admission_number}</p></div>
                        </div>
                        <div className="results-period-info">
                            <div><strong>Class</strong><span>{selectedClass?.class_name}</span></div>
                            <div><strong>Academic Session</strong><span>{academicSession}</span></div>
                            <div><strong>Term</strong><span>{selectedTerm}</span></div>
                        </div>

                        <div className="subject-results-heading"><BookOpen size={21} /><h3>Subject Scores</h3></div>
                        <div className="results-scoring-guide results-no-print"><p><strong>Scoring Guide:</strong> CA = 40 marks | Examination = 60 marks | Total = 100 marks</p></div>
                        {loading && <div className="results-message">Loading subject scores...</div>}
                        {!loading && classSubjects.length > 0 && (
                            <div className="results-entry-table-wrapper">
                                <table className="results-entry-table">
                                    <thead><tr><th>S/N</th><th>Subject</th><th>CA (40)</th><th>Exam (60)</th><th>Total (100)</th><th>Grade</th></tr></thead>
                                    <tbody>{classSubjects.map((subject, index) => {
                                        const score = getStudentScore(selectedStudent.id, subject.class_subject_id);
                                        const total = Number(score.ca || 0) + Number(score.exam || 0);
                                        const complete = score.ca !== "" && score.exam !== "";
                                        const locked = isSubjectLocked(subject);
                                        const row = getSubjectRow(subject);
                                        const status = getSubjectStatus(subject);
                                        return <tr key={subject.class_subject_id}>
                                            <td data-label="S/N">{index + 1}</td>
                                            <td data-label="Subject" className="results-subject-cell">{subject.subject_name}{locked && <small className="teacher-submission-status"> {status}</small>}{!locked && status === "published" && !row?.result_id && <small className="teacher-submission-status"> Late entry</small>}</td>
                                            <td data-label="CA (40)"><input type="text" inputMode="numeric" value={score.ca} placeholder="0 - 40" disabled={locked || saving || submitting} aria-label={`${subject.subject_name} CA score`} onChange={(event) => updateScore(subject.class_subject_id, "ca", event.target.value)} /></td>
                                            <td data-label="Exam (60)"><input type="text" inputMode="numeric" value={score.exam} placeholder="0 - 60" disabled={locked || saving || submitting} aria-label={`${subject.subject_name} exam score`} onChange={(event) => updateScore(subject.class_subject_id, "exam", event.target.value)} /></td>
                                            <td data-label="Total (100)"><strong>{complete ? total : row?.total_score ?? "-"}</strong></td>
                                            <td data-label="Grade"><span className={`results-grade results-grade-${getGrade(complete ? total : Number(row?.total_score || 0))}`}>{complete || row?.total_score !== null && row?.total_score !== undefined ? getGrade(complete ? total : Number(row.total_score)) : "-"}</span></td>
                                        </tr>;
                                    })}</tbody>
                                </table>
                            </div>
                        )}

                        {currentSummary && <div className="results-overall-summary">
                            <h3>Overall Student Result</h3>
                            <div className="results-overall-grid">
                                <div className="results-overall-card"><span>Subjects completed</span><strong>{currentSummary.completed} / {classSubjects.length}</strong></div>
                                <div className="results-overall-card"><span>Total score</span><strong>{currentSummary.total}<small> / {classSubjects.length * 100}</small></strong></div>
                                <div className="results-overall-card highlight"><span>Average</span><strong>{currentSummary.average === null ? "Pending" : formatNumber(currentSummary.average)}</strong></div>
                                <div className="results-overall-card"><span>Percentage</span><strong>{currentSummary.percentage === null ? "Pending" : `${currentSummary.percentage.toFixed(2)}%`}</strong></div>
                                <div className="results-overall-card"><span>Overall grade</span><strong>{currentSummary.isComplete ? getGrade(currentSummary.average) : "Pending"}</strong></div>
                            </div>
                            {!currentSummary.isComplete && <p className="results-summary-note">The summary updates as scores are entered. Each subject must have both scores.</p>}
                        </div>}

                        {message && <div className={`results-message ${message.type}`} role={message.type === "error" ? "alert" : "status"}>{message.text}</div>}
                        <div className="results-validation-section results-no-print">
                            <p>Save this student's scores for all editable assigned subjects. Submit complete class subjects for admin review from the student list.</p>
                            <div className="results-validation-buttons">
                                <button type="button" onClick={handleSaveStudent} disabled={saving || submitting || loading || !selectedEditableSubjects.length}>
                                    <Upload size={16} /> {saving ? "Saving Results..." : "Save Student Results"}
                                </button>
                                <button type="button" className="results-secondary-action" onClick={() => setPickedStudentId("")} disabled={saving || submitting}>
                                    Back to Students
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </div>
        </TeacherLayout>
    );
}

export default UploadResults;