import { useEffect, useMemo, useState } from "react";
import { useSelector } from "react-redux";
import {
    CalendarCheck,
    Users,
    CheckCircle,
    XCircle,
    Clock,
    Save
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    capitalize,
    getApiMessage,
    getAssignedClasses,
    getClassAttendance,
    getTodayInLagos,
    saveBulkAttendance
} from "../../services/teacher/teacherService";

import "../../styles/teacherPortalExtras.css";

function TeacherAttendance() {
    const teacher = useSelector((state) => state.teacherPortal.teacher);
    const classes = useMemo(() => getAssignedClasses(teacher), [teacher]);

    const today = getTodayInLagos();

    // The class the teacher picked. Until they pick one, the first
    // assigned class is used (derived, so no effect is needed).
    const [pickedClassId, setPickedClassId] = useState("");

    const selectedClassId =
        pickedClassId || (classes[0] ? String(classes[0].class_id) : "");

    const [attendanceDate, setAttendanceDate] = useState(today);

    const [students, setStudents] = useState([]);
    const [loading, setLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [dirty, setDirty] = useState(false);
    const [message, setMessage] = useState(null);
    const [reloadKey, setReloadKey] = useState(0);

    // Load the class register whenever the class or date changes.
    useEffect(() => {
        if (!selectedClassId || !attendanceDate) return;

        let cancelled = false;

        const load = async () => {
            setLoading(true);

            try {
                const data = await getClassAttendance({
                    class_id: Number(selectedClassId),
                    attendance_date: attendanceDate
                });

                if (cancelled) return;

                setStudents(data.students || []);
                setDirty(false);
            } catch (error) {
                if (cancelled) return;

                setStudents([]);
                setMessage({
                    type: "error",
                    text: getApiMessage(
                        error,
                        "Could not load the class attendance."
                    )
                });
            } finally {
                if (!cancelled) setLoading(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [selectedClassId, attendanceDate, reloadKey]);

    const confirmDiscard = () =>
        !dirty ||
        window.confirm(
            "You have unsaved attendance changes. Discard them and continue?"
        );

    const handleClassChange = (event) => {
        if (!confirmDiscard()) return;

        setMessage(null);
        setPickedClassId(event.target.value);
    };

    const handleDateChange = (event) => {
        const value = event.target.value;

        if (!value || !confirmDiscard()) return;

        setMessage(null);
        setAttendanceDate(value);
    };

    const updateAttendance = (studentId, status) => {
        setDirty(true);

        setStudents((previous) =>
            previous.map((student) =>
                student.student_id === studentId
                    ? { ...student, status: status || null }
                    : student
            )
        );
    };

    const markAllPresent = () => {
        setDirty(true);

        setStudents((previous) =>
            previous.map((student) => ({ ...student, status: "present" }))
        );
    };

    const count = (status) =>
        students.filter((student) => student.status === status).length;

    const presentCount = count("present");
    const absentCount = count("absent");
    const lateCount = count("late");
    const unmarkedCount = students.filter((student) => !student.status).length;

    const selectedClass = classes.find(
        (item) => String(item.class_id) === selectedClassId
    );

    const handleSaveAttendance = async () => {
        const marked = students.filter((student) => student.status);

        if (marked.length === 0) {
            setMessage({
                type: "error",
                text: "Mark at least one student before saving."
            });
            return;
        }

        if (
            unmarkedCount > 0 &&
            !window.confirm(
                `${unmarkedCount} student(s) are not marked and will be skipped. Save anyway?`
            )
        ) {
            return;
        }

        setSaving(true);
        setMessage(null);

        try {
            await saveBulkAttendance({
                attendance_date: attendanceDate,
                students: marked.map((student) => ({
                    student_id: student.student_id,
                    status: student.status
                }))
            });

            setMessage({
                type: "success",
                text: "Attendance saved successfully."
            });
            setDirty(false);
            setReloadKey((key) => key + 1);
        } catch (error) {
            setMessage({
                type: "error",
                text: getApiMessage(error, "Could not save attendance.")
            });
        } finally {
            setSaving(false);
        }
    };

    return (
        <TeacherLayout>
            <div className="teacher-page">

                {/* Page Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Student Attendance</h2>
                        <p>Record and manage daily student attendance.</p>
                    </div>
                </div>

                {message && (
                    <div
                        className={`teacher-message ${message.type}`}
                        role={message.type === "error" ? "alert" : "status"}
                    >
                        {message.text}
                    </div>
                )}

                {classes.length === 0 && (
                    <div className="teacher-message info">
                        No classes have been assigned to you yet.
                    </div>
                )}

                {/* Attendance Selection */}
                <div className="teacher-attendance-selection">

                    <div className="teacher-attendance-field">
                        <label>Select Class</label>

                        <select
                            value={selectedClassId}
                            onChange={handleClassChange}
                            disabled={classes.length === 0 || saving}
                        >
                            {classes.map((item) => (
                                <option key={item.class_id} value={item.class_id}>
                                    {item.class_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="teacher-attendance-field">
                        <label>Attendance Date</label>

                        <input
                            type="date"
                            value={attendanceDate}
                            max={today}
                            onChange={handleDateChange}
                            disabled={saving}
                        />
                    </div>

                    <button
                        className="teacher-mark-all-btn"
                        onClick={markAllPresent}
                        disabled={loading || saving || students.length === 0}
                    >
                        <CheckCircle size={17} />
                        Mark All Present
                    </button>

                </div>

                {/* Statistics */}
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
                        <div className="teacher-stat-icon green">
                            <CheckCircle size={23} />
                        </div>
                        <div>
                            <p>Present</p>
                            <h3>{presentCount}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon orange">
                            <XCircle size={23} />
                        </div>
                        <div>
                            <p>Absent</p>
                            <h3>{absentCount}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon blue">
                            <Clock size={23} />
                        </div>
                        <div>
                            <p>Late</p>
                            <h3>{lateCount}</h3>
                        </div>
                    </div>

                </div>

                {/* Attendance Table */}
                <div className="teacher-panel">

                    <div className="teacher-panel-header">
                        <div>
                            <h3>Daily Attendance</h3>
                            <p>
                                {selectedClass?.class_name || "-"} · {attendanceDate}
                            </p>
                        </div>

                        <span className="teacher-count-badge">
                            {students.length} Students
                            {unmarkedCount > 0 && ` · ${unmarkedCount} not marked`}
                        </span>
                    </div>

                    <div className="teacher-table-wrapper">
                        <table className="teacher-table">
                            <thead>
                                <tr>
                                    <th>S/N</th>
                                    <th>Admission Number</th>
                                    <th>Student Name</th>
                                    <th>Attendance Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading && (
                                    <tr>
                                        <td colSpan="4" className="teacher-empty-state">
                                            Loading students...
                                        </td>
                                    </tr>
                                )}

                                {!loading && students.length === 0 && (
                                    <tr>
                                        <td colSpan="4" className="teacher-empty-state">
                                            No students found for this class.
                                        </td>
                                    </tr>
                                )}

                                {!loading &&
                                    students.map((student, index) => (
                                        <tr key={student.student_id}>
                                            <td>{index + 1}</td>
                                            <td>{student.admission_number}</td>
                                            <td>{student.full_name}</td>
                                            <td>
                                                <select
                                                    className={`teacher-attendance-status ${student.status || "unmarked"}`}
                                                    value={student.status || ""}
                                                    disabled={saving}
                                                    onChange={(event) =>
                                                        updateAttendance(
                                                            student.student_id,
                                                            event.target.value
                                                        )
                                                    }
                                                >
                                                    <option value="">Not marked</option>
                                                    <option value="present">
                                                        {capitalize("present")}
                                                    </option>
                                                    <option value="absent">
                                                        {capitalize("absent")}
                                                    </option>
                                                    <option value="late">
                                                        {capitalize("late")}
                                                    </option>
                                                </select>
                                            </td>
                                        </tr>
                                    ))}
                            </tbody>
                        </table>
                    </div>

                    <div className="teacher-attendance-footer">
                        <p>
                            <CalendarCheck size={17} />
                            Check each student's attendance before saving.
                        </p>

                        <button
                            className="teacher-save-attendance-btn"
                            onClick={handleSaveAttendance}
                            disabled={saving || loading || students.length === 0}
                        >
                            <Save size={17} />
                            {saving ? "Saving..." : "Save Attendance"}
                        </button>
                    </div>

                </div>

            </div>
        </TeacherLayout>
    );
}

export default TeacherAttendance;