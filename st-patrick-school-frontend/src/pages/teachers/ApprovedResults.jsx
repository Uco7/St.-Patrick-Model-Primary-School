import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    CheckCircle,
    Users,
    BookOpen,
    Clock,
    Printer
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import { fetchTeacherPeriodsThunk } from "../../features/teachers/teacherPortalSlice";

import {
    getApiMessage,
    getAssignedClasses,
    getClassApprovedResults
} from "../../services/teacher/teacherService";

import "../../styles/teacherPortal.css";
import "../../styles/teacherPortalExtras.css";

const TERM_ORDER = ["First Term", "Second Term", "Third Term"];

const sortTerms = (periods) =>
    [...periods].sort(
        (a, b) => TERM_ORDER.indexOf(a.term) - TERM_ORDER.indexOf(b.term)
    );

const ordinal = (number) => {
    const lastTwo = number % 100;

    if (lastTwo >= 11 && lastTwo <= 13) return `${number}th`;

    const suffix = { 1: "st", 2: "nd", 3: "rd" }[number % 10] || "th";

    return `${number}${suffix}`;
};


function ApprovedResults() {
    const dispatch = useDispatch();

    const { teacher, periods, periodsStatus } = useSelector(
        (state) => state.teacherPortal
    );

    const classes = useMemo(() => getAssignedClasses(teacher), [teacher]);

    // What the teacher picked. Until they pick something, the defaults
    // below are derived during render, so no effect has to copy them
    // into state.
    const [pickedClassId, setPickedClassId] = useState("");
    const [pickedSession, setPickedSession] = useState("");
    const [pickedTerm, setPickedTerm] = useState("");

    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");

    // Default class: the first assigned class.
    const classId =
        pickedClassId || (classes[0] ? String(classes[0].class_id) : "");

    // Default period: the active one, otherwise the newest.
    const defaultPeriod = useMemo(() => {
        if (periods.length === 0) return null;

        return (
            periods.find((period) => period.is_active) ||
            periods.reduce((latest, period) =>
                period.id > latest.id ? period : latest
            )
        );
    }, [periods]);

    const session = pickedSession || defaultPeriod?.academic_year || "";

    // Load academic periods once.
    useEffect(() => {
        if (periodsStatus === "idle") {
            dispatch(fetchTeacherPeriodsThunk());
        }
    }, [dispatch, periodsStatus]);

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
                periods.filter((period) => period.academic_year === session)
            ),
        [periods, session]
    );

    const fallbackTerm =
        defaultPeriod && defaultPeriod.academic_year === session
            ? defaultPeriod.term
            : terms[0]?.term;

    const term = terms.some((period) => period.term === pickedTerm)
        ? pickedTerm
        : fallbackTerm || "";

    const periodId = periods.find(
        (period) => period.academic_year === session && period.term === term
    )?.id;

    const handleSessionChange = (event) => {
        const nextSession = event.target.value;
        const firstTerm = sortTerms(
            periods.filter((period) => period.academic_year === nextSession)
        )[0];

        setPickedSession(nextSession);
        setPickedTerm(firstTerm ? firstTerm.term : "");
    };

    // Load the approved class results.
    useEffect(() => {
        if (!classId || !periodId) return;

        let cancelled = false;

        const load = async () => {
            setLoading(true);
            setError("");

            try {
                const result = await getClassApprovedResults({
                    class_id: classId,
                    academic_period_id: periodId
                });

                if (!cancelled) setData(result);
            } catch (loadError) {
                if (!cancelled) {
                    setData(null);
                    setError(
                        getApiMessage(
                            loadError,
                            "Could not load the approved results."
                        )
                    );
                }
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [classId, periodId]);

    const subjects = data?.subjects ?? [];
    const students = data?.students ?? [];
    const showPosition = Boolean(data?.all_subjects_approved);

    return (
        <TeacherLayout>
            <div className="teacher-page">

                <div className="teacher-page-heading">
                    <div>
                        <h2>Approved Results</h2>
                        <p>
                            View the approved results of the classes you
                            teach, subject by subject.
                        </p>
                    </div>

                    {data && subjects.length > 0 && (
                        <button
                            type="button"
                            className="teacher-back-btn"
                            onClick={() => window.print()}
                        >
                            <Printer size={17} />
                            Print
                        </button>
                    )}
                </div>

                {/* Selection */}
                <div className="teacher-result-selection">

                    <div className="teacher-result-field">
                        <label htmlFor="approved-class">Class</label>

                        <select
                            id="approved-class"
                            value={classId}
                            onChange={(event) => setPickedClassId(event.target.value)}
                            disabled={classes.length === 0}
                        >
                            {classes.length === 0 && (
                                <option value="">No assigned classes</option>
                            )}

                            {classes.map((schoolClass) => (
                                <option
                                    key={schoolClass.class_id}
                                    value={schoolClass.class_id}
                                >
                                    {schoolClass.class_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="teacher-result-field">
                        <label htmlFor="approved-session">
                            Academic Session
                        </label>

                        <select
                            id="approved-session"
                            value={session}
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

                            {sessions.map((item) => (
                                <option key={item} value={item}>
                                    {item}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="teacher-result-field">
                        <label htmlFor="approved-term">Term</label>

                        <select
                            id="approved-term"
                            value={term}
                            onChange={(event) => setPickedTerm(event.target.value)}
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

                {error && (
                    <div className="teacher-message error" role="alert">
                        {error}
                    </div>
                )}

                {loading && (
                    <div className="teacher-message" role="status">
                        Loading approved results...
                    </div>
                )}

                {data && !loading && (
                    <>
                        {/* Summary */}
                        <div className="teacher-stats-grid">

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon green">
                                    <Users size={23} />
                                </div>
                                <div>
                                    <p>Students</p>
                                    <h3>{data.total_students}</h3>
                                </div>
                            </div>

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon blue">
                                    <BookOpen size={23} />
                                </div>
                                <div>
                                    <p>Approved Subjects</p>
                                    <h3>
                                        {subjects.length}/{data.total_subjects}
                                    </h3>
                                </div>
                            </div>

                            <div className="teacher-stat-card">
                                <div className="teacher-stat-icon orange">
                                    {data.all_subjects_approved ? (
                                        <CheckCircle size={23} />
                                    ) : (
                                        <Clock size={23} />
                                    )}
                                </div>
                                <div>
                                    <p>Class Status</p>
                                    <h3 className="teacher-result-stat-text">
                                        {data.all_subjects_approved
                                            ? "All approved"
                                            : "In progress"}
                                    </h3>
                                </div>
                            </div>

                        </div>

                        {data.pending_subjects.length > 0 && (
                            <div className="teacher-message info">
                                Still waiting for approval:{" "}
                                {data.pending_subjects
                                    .map(
                                        (subject) =>
                                            `${subject.subject_name} (${String(subject.status).replace("_", " ")})`
                                    )
                                    .join(", ")}
                                . Totals and averages cover only the approved
                                subjects, and positions appear once every
                                subject is approved.
                            </div>
                        )}

                        {/* Results table */}
                        <div className="teacher-panel">

                            <div className="teacher-panel-header">
                                <div>
                                    <h3>Class Results</h3>
                                    <p>
                                        {data.class?.class_name} · {session} ·{" "}
                                        {term}
                                    </p>
                                </div>
                            </div>

                            {subjects.length === 0 ? (
                                <p className="teacher-empty-state">
                                    No subject results have been approved for
                                    this class and term yet.
                                </p>
                            ) : (
                                <div className="teacher-table-wrapper">
                                    <table className="teacher-table">
                                        <thead>
                                            <tr>
                                                <th>S/N</th>
                                                <th>Student</th>

                                                {subjects.map((subject) => (
                                                    <th key={subject.subject_id}>
                                                        {subject.subject_name}
                                                    </th>
                                                ))}

                                                <th>Total</th>
                                                <th>Average</th>
                                                {showPosition && <th>Position</th>}
                                            </tr>
                                        </thead>

                                        <tbody>
                                            {students.map((student, index) => (
                                                <tr key={student.student_id}>
                                                    <td>{index + 1}</td>

                                                    <td>
                                                        {student.full_name}
                                                        <br />
                                                        <small>
                                                            {student.admission_number}
                                                        </small>
                                                    </td>

                                                    {subjects.map((subject) => {
                                                        const score =
                                                            student.scores[
                                                                subject.subject_id
                                                            ];

                                                        return (
                                                            <td key={subject.subject_id}>
                                                                {score === null ||
                                                                score === undefined
                                                                    ? "—"
                                                                    : score}
                                                            </td>
                                                        );
                                                    })}

                                                    <td>
                                                        <strong>
                                                            {student.subjects_completed > 0
                                                                ? student.total_obtained
                                                                : "—"}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {student.average ?? "—"}
                                                    </td>

                                                    {showPosition && (
                                                        <td>
                                                            {student.position
                                                                ? ordinal(student.position)
                                                                : "—"}
                                                        </td>
                                                    )}
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}

                        </div>
                    </>
                )}

            </div>
        </TeacherLayout>
    );
}

export default ApprovedResults;