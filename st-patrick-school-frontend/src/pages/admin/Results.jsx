import { useState, useEffect, useMemo } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    FileText,
    CalendarDays,
    GraduationCap,
    Eye,
    ArrowLeft,
    BookOpen,
    Calculator,
    MessageSquare,
    Upload,
    Printer,
    RotateCcw
} from "lucide-react";

import {
    clearUploadStatus,
    clearClassSelection,
    fetchAcademicPeriodsThunk,
    fetchAllClassesThunk,
    fetchStudentsByClassThunk,
    fetchClassSubjectsThunk,
    uploadAdminStudentResultsThunk
} from "../../features/studentManagement/resultManagementSlice";

import AdminLayout from "../../components/AdminLayout";
import "../../styles/results.css";


// ========================================
// HELPERS
// ========================================

const getGrade = (total) => {
    if (total >= 70) return "A";
    if (total >= 60) return "B";
    if (total >= 50) return "C";
    if (total >= 45) return "D";
    if (total >= 40) return "E";
    return "F";
};

const formatNumber = (value) =>
    Number.isInteger(value) ? String(value) : value.toFixed(2);


function Results() {
    const dispatch = useDispatch();

    // ========================================
    // REDUX STATE
    // ========================================

    const {
        uploading,
        uploadSuccess,
        error: uploadError,

        academicPeriods,
        loadingAcademicPeriods,
        academicPeriodsError,

        classes,
        loadingClasses,
        classesError,

        classStudents,
        loadingClassStudents,
        classStudentsError,

        classSubjects,
        loadingClassSubjects,
        classSubjectsError
    } = useSelector((state) => state.resultManagement);


    // ========================================
    // LOCAL STATE
    // ========================================

    const [selectedClassId, setSelectedClassId] = useState("");
    const [academicSession, setAcademicSession] = useState("");
    const [selectedTerm, setSelectedTerm] = useState("");
    const [selectedStudent, setSelectedStudent] = useState(null);

    const [scores, setScores] = useState({});
    const [adminComment, setAdminComment] = useState("");

    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");


    // ========================================
    // LOAD INITIAL DATA
    // ========================================

    useEffect(() => {
        dispatch(fetchAcademicPeriodsThunk());
        dispatch(fetchAllClassesThunk());

        return () => {
            dispatch(clearClassSelection());
            dispatch(clearUploadStatus());
        };
    }, [dispatch]);


    // ========================================
    // DERIVED SELECTIONS
    // ========================================

    const selectedClass = useMemo(
        () =>
            classes.find(
                (schoolClass) =>
                    String(schoolClass.id) === String(selectedClassId)
            ),
        [classes, selectedClassId]
    );

    const academicSessions = useMemo(
        () => [
            ...new Set(
                academicPeriods.map((period) => period.academic_year)
            )
        ],
        [academicPeriods]
    );

    const terms = academicPeriods.filter(
        (period) => period.academic_year === academicSession
    );

    const selectedAcademicPeriod = academicPeriods.find(
        (period) =>
            period.academic_year === academicSession &&
            period.term === selectedTerm
    );

    const academicPeriodId = selectedAcademicPeriod?.id;


    // ========================================
    // LOAD CLASS STUDENTS AND SUBJECTS
    // ========================================

    useEffect(() => {
        if (!selectedClassId) {
            dispatch(clearClassSelection());
            return;
        }

        dispatch(fetchStudentsByClassThunk(selectedClassId));
        dispatch(fetchClassSubjectsThunk(selectedClassId));
    }, [dispatch, selectedClassId]);


    // ========================================
    // SCORE HELPERS
    // ========================================

    const getSubjectScore = (classSubjectId) =>
        scores[classSubjectId] || { ca: "", exam: "" };

    const calculateTotal = (classSubjectId) => {
        const subjectScore = getSubjectScore(classSubjectId);

        return (
            Number(subjectScore.ca || 0) +
            Number(subjectScore.exam || 0)
        );
    };


    // ========================================
    // OVERALL RESULT: TOTAL, AVERAGE, PERCENTAGE
    //
    // Total / average use every subject that has both scores,
    // so the admin sees the figures build up while typing.
    // They are final once every subject is complete.
    // ========================================

    const resultSummary = useMemo(() => {
        const totalSubjects = classSubjects.length;

        const completed = classSubjects.filter((subject) => {
            const score = scores[subject.class_subject_id];
            return score && score.ca !== "" && score.exam !== "";
        });

        const completedSubjects = completed.length;

        const totalScore = completed.reduce(
            (sum, subject) => {
                const score = scores[subject.class_subject_id];
                return sum + Number(score.ca) + Number(score.exam);
            },
            0
        );

        const maximumScore = totalSubjects * 100;
        const isComplete =
            totalSubjects > 0 && completedSubjects === totalSubjects;

        const average =
            completedSubjects > 0 ? totalScore / completedSubjects : null;

        const percentage = isComplete
            ? (totalScore / maximumScore) * 100
            : null;

        return {
            totalSubjects,
            completedSubjects,
            totalScore,
            maximumScore,
            average,
            percentage,
            isComplete
        };
    }, [classSubjects, scores]);


    // ========================================
    // HANDLE SCORE CHANGES (CA = 40, EXAM = 60)
    // ========================================

    const clearMessages = () => {
        setErrorMessage("");
        setSuccessMessage("");
        dispatch(clearUploadStatus());
    };

    const handleScoreChange = (classSubjectId, field, value) => {
        if (value !== "" && !/^\d+$/.test(value)) return;

        const maximum = field === "ca" ? 40 : 60;

        if (value !== "" && Number(value) > maximum) return;

        setScores((previousScores) => ({
            ...previousScores,
            [classSubjectId]: {
                ...(previousScores[classSubjectId] || { ca: "", exam: "" }),
                [field]: value
            }
        }));

        clearMessages();
    };

    const handleResetScores = () => {
        setScores({});
        clearMessages();
    };


    // ========================================
    // SELECT STUDENT / BACK
    // ========================================

    const handleViewResults = (student) => {
        setSelectedStudent(student);
        setScores({});
        setAdminComment("");
        clearMessages();
    };

    const handleBack = () => {
        setSelectedStudent(null);
        setScores({});
        setAdminComment("");
        clearMessages();
    };

    const resetSelection = () => {
        setSelectedStudent(null);
        setScores({});
        clearMessages();
    };


    // ========================================
    // VALIDATE RESULT SCORES
    // ========================================

    const validateResults = () => {
        if (!selectedStudent) return "Please select a student.";
        if (!academicPeriodId) return "Please select a valid academic period.";
        if (!selectedClassId) return "Please select a class.";
        if (classSubjects.length === 0) {
            return "No subjects are assigned to this class.";
        }

        for (const subject of classSubjects) {
            const subjectScore = getSubjectScore(subject.class_subject_id);

            if (subjectScore.ca === "" || subjectScore.exam === "") {
                return `Please enter both CA and Examination scores for ${subject.subject_name}.`;
            }

            const ca = Number(subjectScore.ca);
            const exam = Number(subjectScore.exam);

            if (!Number.isInteger(ca) || ca < 0 || ca > 40) {
                return `CA score for ${subject.subject_name} must be between 0 and 40.`;
            }

            if (!Number.isInteger(exam) || exam < 0 || exam > 60) {
                return `Examination score for ${subject.subject_name} must be between 0 and 60.`;
            }
        }

        return null;
    };

    const handleResultsValidation = () => {
        setErrorMessage("");
        setSuccessMessage("");

        const validationError = validateResults();

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        setSuccessMessage(
            "All subject scores are valid. You can now upload this student's results."
        );
    };


    // ========================================
    // UPLOAD STUDENT RESULTS
    // ========================================

    const handleUploadResults = async () => {
        setErrorMessage("");
        setSuccessMessage("");

        const validationError = validateResults();

        if (validationError) {
            setErrorMessage(validationError);
            return;
        }

        const results = classSubjects.map((subject) => {
            const subjectScore = getSubjectScore(subject.class_subject_id);

            return {
                class_subject_id: subject.class_subject_id,
                ca_score: Number(subjectScore.ca),
                exam_score: Number(subjectScore.exam)
            };
        });

        try {
            await dispatch(
                uploadAdminStudentResultsThunk({
                    student_id: selectedStudent.id,
                    academic_period_id: academicPeriodId,
                    results
                })
            ).unwrap();

            setSuccessMessage("Student results uploaded successfully.");
        } catch (error) {
            setErrorMessage(
                typeof error === "string"
                    ? error
                    : "Failed to upload student results."
            );
        }
    };


    // ========================================
    // SELECTED STUDENT RESULTS VIEW
    // ========================================

    if (selectedStudent) {
        const locked = uploading || uploadSuccess;

        return (
            <AdminLayout>
                <div className="results-page">

                    <div className="results-header results-no-print">
                        <div className="results-header-text">
                            <h2>Results Management</h2>
                            <p>Enter and upload individual student results.</p>
                        </div>
                    </div>

                    <div className="student-results-entry">

                        <div className="results-toolbar results-no-print">
                            <button
                                type="button"
                                className="results-back-button"
                                onClick={handleBack}
                                disabled={uploading}
                            >
                                <ArrowLeft size={18} />
                                Back to Students
                            </button>

                            <div className="results-toolbar-actions">
                                <button
                                    type="button"
                                    className="results-ghost-button"
                                    onClick={handleResetScores}
                                    disabled={locked}
                                >
                                    <RotateCcw size={16} />
                                    Clear scores
                                </button>

                                <button
                                    type="button"
                                    className="results-ghost-button"
                                    onClick={() => window.print()}
                                >
                                    <Printer size={16} />
                                    Print tally
                                </button>
                            </div>
                        </div>

                        <div className="student-results-heading">
                            <GraduationCap size={35} />

                            <div>
                                <h3>{selectedStudent.full_name}</h3>
                                <p>
                                    Admission Number:{" "}
                                    {selectedStudent.admission_number}
                                </p>
                            </div>
                        </div>

                        <div className="results-period-info">
                            <div>
                                <strong>Class</strong>
                                <span>{selectedClass?.class_name}</span>
                            </div>

                            <div>
                                <strong>Academic Session</strong>
                                <span>{academicSession}</span>
                            </div>

                            <div>
                                <strong>Term</strong>
                                <span>{selectedTerm}</span>
                            </div>
                        </div>

                        <div className="subject-results-heading">
                            <BookOpen size={21} />
                            <h3>Subject Scores</h3>
                        </div>

                        <div className="results-scoring-guide results-no-print">
                            <p>
                                <strong>Scoring Guide:</strong> CA = 40 marks
                                | Examination = 60 marks | Total = 100 marks
                            </p>
                        </div>

                        {loadingClassSubjects && (
                            <div className="results-message">
                                Loading class subjects...
                            </div>
                        )}

                        {classSubjectsError && (
                            <div className="results-message error">
                                {classSubjectsError}
                            </div>
                        )}

                        {uploading && (
                            <div className="results-message results-no-print">
                                Uploading student results...
                            </div>
                        )}

                        {uploadError && (
                            <div className="results-message error results-no-print">
                                {uploadError}
                            </div>
                        )}

                        {uploadSuccess && (
                            <div className="results-message success results-no-print">
                                Results uploaded successfully.
                            </div>
                        )}

                        {!loadingClassSubjects &&
                            !classSubjectsError &&
                            classSubjects.length > 0 && (
                                <>
                                    {/* SUBJECT SCORES TABLE */}

                                    <div className="results-entry-table-wrapper">
                                        <table className="results-entry-table">
                                            <thead>
                                                <tr>
                                                    <th>S/N</th>
                                                    <th>Subject</th>
                                                    <th>CA (40)</th>
                                                    <th>Exam (60)</th>
                                                    <th>Total (100)</th>
                                                    <th>Grade</th>
                                                </tr>
                                            </thead>

                                            <tbody>
                                                {classSubjects.map((subject, index) => {
                                                    const classSubjectId =
                                                        subject.class_subject_id;

                                                    const subjectScore =
                                                        getSubjectScore(classSubjectId);

                                                    const total =
                                                        calculateTotal(classSubjectId);

                                                    const hasBothScores =
                                                        subjectScore.ca !== "" &&
                                                        subjectScore.exam !== "";

                                                    return (
                                                        <tr key={classSubjectId}>
                                                            <td data-label="S/N">
                                                                {index + 1}
                                                            </td>

                                                            <td
                                                                data-label="Subject"
                                                                className="results-subject-cell"
                                                            >
                                                                {subject.subject_name}
                                                            </td>

                                                            <td data-label="CA (40)">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={subjectScore.ca}
                                                                    placeholder="0 - 40"
                                                                    disabled={locked}
                                                                    aria-label={`${subject.subject_name} CA score`}
                                                                    onChange={(event) =>
                                                                        handleScoreChange(
                                                                            classSubjectId,
                                                                            "ca",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </td>

                                                            <td data-label="Exam (60)">
                                                                <input
                                                                    type="text"
                                                                    inputMode="numeric"
                                                                    value={subjectScore.exam}
                                                                    placeholder="0 - 60"
                                                                    disabled={locked}
                                                                    aria-label={`${subject.subject_name} exam score`}
                                                                    onChange={(event) =>
                                                                        handleScoreChange(
                                                                            classSubjectId,
                                                                            "exam",
                                                                            event.target.value
                                                                        )
                                                                    }
                                                                />
                                                            </td>

                                                            <td data-label="Total (100)">
                                                                <strong>
                                                                    {hasBothScores ? total : "-"}
                                                                </strong>
                                                            </td>

                                                            <td data-label="Grade">
                                                                {hasBothScores ? (
                                                                    <span
                                                                        className={`results-grade results-grade-${getGrade(total)}`}
                                                                    >
                                                                        {getGrade(total)}
                                                                    </span>
                                                                ) : (
                                                                    "-"
                                                                )}
                                                            </td>
                                                        </tr>
                                                    );
                                                })}
                                            </tbody>

                                            <tfoot>
                                                <tr>
                                                    <td
                                                        colSpan={4}
                                                        className="results-foot-label"
                                                    >
                                                        Total score
                                                    </td>
                                                    <td data-label="Total score" colSpan={2}>
                                                        <strong>
                                                            {resultSummary.completedSubjects > 0
                                                                ? `${resultSummary.totalScore} / ${resultSummary.completedSubjects * 100}`
                                                                : "-"}
                                                        </strong>
                                                    </td>
                                                </tr>

                                                <tr>
                                                    <td
                                                        colSpan={4}
                                                        className="results-foot-label"
                                                    >
                                                        Average
                                                    </td>
                                                    <td data-label="Average" colSpan={2}>
                                                        <strong>
                                                            {resultSummary.average !== null
                                                                ? formatNumber(resultSummary.average)
                                                                : "-"}
                                                        </strong>
                                                    </td>
                                                </tr>
                                            </tfoot>
                                        </table>
                                    </div>


                                    {/* OVERALL STUDENT RESULT */}

                                    <div className="results-overall-summary">

                                        <h3>Overall Student Result</h3>

                                        <div className="results-overall-grid">

                                            <div className="results-overall-card">
                                                <span>Subjects completed</span>
                                                <strong>
                                                    {resultSummary.completedSubjects} /{" "}
                                                    {resultSummary.totalSubjects}
                                                </strong>
                                            </div>

                                            <div className="results-overall-card">
                                                <span>Total score</span>
                                                <strong>
                                                    {resultSummary.totalScore}
                                                    <small>
                                                        {" "}/ {resultSummary.maximumScore}
                                                    </small>
                                                </strong>
                                            </div>

                                            <div className="results-overall-card highlight">
                                                <span>Average</span>
                                                <strong>
                                                    {resultSummary.average !== null
                                                        ? formatNumber(resultSummary.average)
                                                        : "Pending"}
                                                </strong>
                                            </div>

                                            <div className="results-overall-card">
                                                <span>Percentage</span>
                                                <strong>
                                                    {resultSummary.percentage !== null
                                                        ? `${resultSummary.percentage.toFixed(2)}%`
                                                        : "Pending"}
                                                </strong>
                                            </div>

                                            <div className="results-overall-card">
                                                <span>Overall grade</span>
                                                <strong>
                                                    {resultSummary.isComplete
                                                        ? getGrade(resultSummary.average)
                                                        : "Pending"}
                                                </strong>
                                            </div>

                                        </div>

                                        {!resultSummary.isComplete && (
                                            <p className="results-summary-note">
                                                Total and average are provisional
                                                until every subject has both scores.
                                                The percentage and overall grade
                                                appear once all are complete.
                                            </p>
                                        )}

                                    </div>
                                </>
                            )}


                        {/* ADMIN COMMENT */}

                        <div className="results-admin-comment results-no-print">

                            <div className="results-section-heading">
                                <MessageSquare size={21} />
                                <h3>Admin Comment</h3>
                            </div>

                            <p>
                                Add an administrative comment about this
                                student's academic performance.
                            </p>

                            <textarea
                                value={adminComment}
                                onChange={(event) => {
                                    setAdminComment(event.target.value);
                                    setErrorMessage("");
                                    setSuccessMessage("");
                                }}
                                placeholder="Enter admin comment here..."
                                rows={4}
                                maxLength={1000}
                                disabled={locked}
                            />

                            <div className="results-comment-footer">
                                <span>{adminComment.length}/1000 characters</span>
                            </div>

                            <p>
                                Note: The current upload API does not save this
                                comment yet.
                            </p>

                        </div>


                        {/* VALIDATION AND UPLOAD */}

                        <div className="results-validation-section results-no-print">

                            <p>
                                Validate all subject scores before uploading
                                this student's results.
                            </p>

                            <div className="results-validation-buttons">
                                <button
                                    type="button"
                                    className="results-secondary-action"
                                    onClick={handleResultsValidation}
                                    disabled={
                                        locked ||
                                        loadingClassSubjects ||
                                        classSubjects.length === 0
                                    }
                                >
                                    <Calculator size={18} />
                                    Validate Results
                                </button>

                                <button
                                    type="button"
                                    onClick={handleUploadResults}
                                    disabled={
                                        locked ||
                                        loadingClassSubjects ||
                                        classSubjects.length === 0
                                    }
                                >
                                    <Upload size={18} />
                                    {uploading ? "Uploading..." : "Upload Results"}
                                </button>
                            </div>

                            {errorMessage && (
                                <div className="results-message error">
                                    {errorMessage}
                                </div>
                            )}

                            {successMessage && (
                                <div className="results-message success">
                                    {successMessage}
                                </div>
                            )}

                        </div>

                    </div>

                </div>
            </AdminLayout>
        );
    }


    // ========================================
    // MAIN RESULTS PAGE
    // ========================================

    return (
        <AdminLayout>
            <div className="results-page">

                <div className="results-header">
                    <div className="results-header-text">
                        <h2>Results Management</h2>
                        <p>Manage student academic results.</p>
                    </div>

                    <div className="results-header-icon">
                        <FileText size={26} />
                    </div>
                </div>


                {/* ACADEMIC PERIOD AND CLASS SELECTION */}

                <div className="results-filter-card">

                    <div className="results-section-heading">
                        <CalendarDays size={22} />
                        <h3>Select Academic Period</h3>
                    </div>

                    <div className="results-filter-grid">

                        <div className="results-form-group">
                            <label htmlFor="results-session">
                                Academic Session
                            </label>

                            <select
                                id="results-session"
                                value={academicSession}
                                disabled={loadingAcademicPeriods}
                                onChange={(event) => {
                                    setAcademicSession(event.target.value);
                                    setSelectedTerm("");
                                    resetSelection();
                                }}
                            >
                                <option value="">
                                    {loadingAcademicPeriods
                                        ? "Loading sessions..."
                                        : "Select Academic Session"}
                                </option>

                                {academicSessions.map((session) => (
                                    <option key={session} value={session}>
                                        {session}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="results-form-group">
                            <label htmlFor="results-term">Term</label>

                            <select
                                id="results-term"
                                value={selectedTerm}
                                disabled={!academicSession}
                                onChange={(event) => {
                                    setSelectedTerm(event.target.value);
                                    resetSelection();
                                }}
                            >
                                <option value="">Select Term</option>

                                {terms.map((period) => (
                                    <option key={period.id} value={period.term}>
                                        {period.term}
                                        {period.is_active ? " (Active)" : ""}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="results-form-group">
                            <label htmlFor="results-class">
                                Class / Stream
                            </label>

                            <select
                                id="results-class"
                                value={selectedClassId}
                                disabled={loadingClasses}
                                onChange={(event) => {
                                    setSelectedClassId(event.target.value);
                                    resetSelection();
                                }}
                            >
                                <option value="">
                                    {loadingClasses
                                        ? "Loading classes..."
                                        : "Select Class"}
                                </option>

                                {classes.map((schoolClass) => (
                                    <option
                                        key={schoolClass.id}
                                        value={schoolClass.id}
                                    >
                                        {schoolClass.class_name}
                                    </option>
                                ))}
                            </select>
                        </div>

                    </div>

                    {loadingAcademicPeriods && (
                        <p className="results-hint">
                            Loading academic periods...
                        </p>
                    )}

                    {academicPeriodsError && (
                        <div className="results-message error">
                            {academicPeriodsError}
                        </div>
                    )}

                    {classesError && (
                        <div className="results-message error">
                            {classesError}
                        </div>
                    )}

                    {!loadingAcademicPeriods &&
                        !academicPeriodsError &&
                        academicPeriods.length === 0 && (
                            <p className="results-hint">
                                No academic periods are available.
                            </p>
                        )}

                    {!loadingClasses &&
                        !classesError &&
                        classes.length === 0 && (
                            <p className="results-hint">
                                No school classes are available.
                            </p>
                        )}

                </div>


                {/* STUDENTS IN SELECTED CLASS */}

                {academicPeriodId && selectedClassId && (
                    <div className="results-student-card">

                        <div className="results-section-heading">
                            <GraduationCap size={23} />
                            <h3>Students in {selectedClass?.class_name}</h3>
                        </div>

                        <p className="results-hint">
                            Select one student to enter their subject scores.
                        </p>

                        {loadingClassStudents && (
                            <p className="results-hint">Loading students...</p>
                        )}

                        {classStudentsError && (
                            <div className="results-message error">
                                {classStudentsError}
                            </div>
                        )}

                        {!loadingClassStudents &&
                            !classStudentsError &&
                            classStudents.length === 0 && (
                                <p className="results-hint">
                                    No students found in this class.
                                </p>
                            )}

                        {!loadingClassStudents &&
                            !classStudentsError &&
                            classStudents.length > 0 && (
                                <div className="results-student-table-wrapper">
                                    <table className="results-student-table">
                                        <thead>
                                            <tr>
                                                <th>S/N</th>
                                                <th>Student Name</th>
                                                <th>Admission Number</th>
                                                <th>Action</th>
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {classStudents.map((student, index) => (
                                                <tr key={student.id}>
                                                    <td data-label="S/N">
                                                        {index + 1}
                                                    </td>

                                                    <td
                                                        data-label="Student"
                                                        className="results-subject-cell"
                                                    >
                                                        {student.full_name}
                                                    </td>

                                                    <td data-label="Admission No.">
                                                        {student.admission_number}
                                                    </td>

                                                    <td className="results-action-cell">
                                                        <button
                                                            type="button"
                                                            onClick={() =>
                                                                handleViewResults(student)
                                                            }
                                                        >
                                                            <Eye size={16} />
                                                            Enter Results
                                                        </button>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                    </div>
                )}

            </div>
        </AdminLayout>
    );
}

export default Results;