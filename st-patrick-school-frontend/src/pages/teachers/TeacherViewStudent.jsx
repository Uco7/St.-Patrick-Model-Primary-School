import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    ArrowLeft,
    CalendarCheck,
    CheckCircle,
    XCircle,
    Clock,
    Percent
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    capitalize,
    formatDate,
    getApiMessage,
    getStudentAttendanceRecords,
    getStudentAttendanceStats,
    getTodayInLagos,
    shiftDate
} from "../../services/teacher/teacherService";

import { fetchMyStudentsThunk } from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortalExtras.css";

const PAGE_SIZE = 10;

// Only fields the backend actually returns are shown.
const PROFILE_FIELDS = [
    ["admission_number", "Admission Number"],
    ["class_name", "Class"],
    ["gender", "Gender"],
    ["date_of_birth", "Date of Birth"],
    ["guardian_name", "Guardian"],
    ["guardian_phone", "Guardian Phone"],
    ["parent_name", "Parent"],
    ["parent_phone", "Parent Phone"],
    ["phone", "Phone"],
    ["email", "Email"],
    ["address", "Address"],
    ["status", "Status"]
];

const formatField = (key, value) => {
    if (key === "date_of_birth") return formatDate(value);
    if (key === "gender" || key === "status") return capitalize(String(value));

    return String(value);
};

const initials = (name) =>
    (name || "?")
        .split(" ")
        .filter(Boolean)
        .slice(0, 2)
        .map((part) => part[0].toUpperCase())
        .join("");

function TeacherViewStudent() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { studentId } = useParams();

    const students = useSelector((state) => state.teacherPortal.students);
    const studentsStatus = useSelector(
        (state) => state.teacherPortal.studentsStatus
    );
    const studentsError = useSelector(
        (state) => state.teacherPortal.studentsError
    );

    const today = getTodayInLagos();

    const [startDate, setStartDate] = useState(shiftDate(today, -90));
    const [endDate, setEndDate] = useState(today);

    const [stats, setStats] = useState(null);
    const [records, setRecords] = useState([]);
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);

    const [loadingAttendance, setLoadingAttendance] = useState(false);
    const [attendanceError, setAttendanceError] = useState("");

    // Reset to the first page when the student or range changes.
    // Done during render (not in an effect), which also avoids one
    // wasted request for the old page number.
    const resetKey = `${studentId}|${startDate}|${endDate}`;
    const [prevResetKey, setPrevResetKey] = useState(resetKey);

    if (prevResetKey !== resetKey) {
        setPrevResetKey(resetKey);
        setPage(1);
    }

    useEffect(() => {
        dispatch(fetchMyStudentsThunk());
    }, [dispatch]);

    const student = useMemo(
        () =>
            students.find(
                (item) =>
                    String(item.id) === String(studentId) ||
                    String(item.student_id) === String(studentId)
            ) || null,
        [students, studentId]
    );

    // The attendance endpoints need the numeric database id.
    const apiStudentId = student
        ? [student.id, student.student_id]
            .map(Number)
            .find((value) => Number.isInteger(value) && value > 0)
        : undefined;

    const studentsLoading =
        studentsStatus === "idle" || studentsStatus === "loading";

    const rangeIsValid = startDate && endDate && startDate <= endDate;

    useEffect(() => {
        if (!apiStudentId || !rangeIsValid) return;

        let cancelled = false;

        const load = async () => {
            setLoadingAttendance(true);
            setAttendanceError("");

            try {
                const [statsData, historyData] = await Promise.all([
                    getStudentAttendanceStats({
                        student_id: apiStudentId,
                        start_date: startDate,
                        end_date: endDate
                    }),
                    getStudentAttendanceRecords({
                        student_id: apiStudentId,
                        start_date: startDate,
                        end_date: endDate,
                        page,
                        limit: PAGE_SIZE
                    })
                ]);

                if (cancelled) return;

                setStats(statsData);
                setRecords(historyData.attendance || []);
                setTotalPages(historyData.totalPages || 1);
            } catch (error) {
                if (cancelled) return;

                setStats(null);
                setRecords([]);
                setAttendanceError(
                    getApiMessage(error, "Could not load attendance.")
                );
            } finally {
                if (!cancelled) setLoadingAttendance(false);
            }
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [apiStudentId, startDate, endDate, page, rangeIsValid]);

    const attendanceCards = [
        {
            title: "Present Days",
            value: stats?.present_days ?? "-",
            icon: CheckCircle,
            color: "green"
        },
        {
            title: "Absent Days",
            value: stats?.absent_days ?? "-",
            icon: XCircle,
            color: "orange"
        },
        {
            title: "Late Days",
            value: stats?.late_days ?? "-",
            icon: Clock,
            color: "blue"
        },
        {
            title: "Attendance Rate",
            value:
                stats?.attendance_percentage !== undefined
                    ? `${stats.attendance_percentage}%`
                    : "-",
            icon: Percent,
            color: "purple"
        }
    ];

    return (
        <TeacherLayout>
            <div className="teacher-page">

                <div className="teacher-page-heading">
                    <div>
                        <h2>Student Details</h2>
                        <p>View a student's profile and attendance record.</p>
                    </div>

                    <button
                        className="teacher-back-btn"
                        onClick={() => navigate("/teacher/my-class")}
                    >
                        <ArrowLeft size={17} />
                        Back to My Class
                    </button>
                </div>

                {studentsLoading && (
                    <div className="teacher-message info">Loading student...</div>
                )}

                {studentsError && (
                    <div className="teacher-message error" role="alert">
                        {studentsError}
                    </div>
                )}

                {!studentsLoading && !studentsError && !student && (
                    <div className="teacher-message error" role="alert">
                        This student was not found in your assigned classes.
                    </div>
                )}

                {student && (
                    <>
                        {/* Profile */}
                        <div className="teacher-student-profile">
                            <div className="teacher-profile-avatar">
                                {initials(student.full_name)}
                            </div>

                            <div>
                                <h3>{student.full_name}</h3>

                                <div className="teacher-profile-grid">
                                    {PROFILE_FIELDS.filter(
                                        ([key]) =>
                                            student[key] !== undefined &&
                                            student[key] !== null &&
                                            student[key] !== ""
                                    ).map(([key, label]) => (
                                        <div key={key}>
                                            <small>{label}</small>
                                            <strong>{formatField(key, student[key])}</strong>
                                        </div>
                                    ))}
                                </div>
                            </div>
                        </div>

                        {/* Attendance */}
                        {attendanceError && (
                            <div className="teacher-message error" role="alert">
                                {attendanceError}
                            </div>
                        )}

                        <div className="teacher-stats-grid">
                            {attendanceCards.map((card) => {
                                const Icon = card.icon;

                                return (
                                    <div className="teacher-stat-card" key={card.title}>
                                        <div className={`teacher-stat-icon ${card.color}`}>
                                            <Icon size={23} />
                                        </div>
                                        <div>
                                            <p>{card.title}</p>
                                            <h3>{card.value}</h3>
                                        </div>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="teacher-panel">

                            <div className="teacher-panel-header">
                                <div>
                                    <h3>Attendance History</h3>
                                    <p>
                                        {stats
                                            ? `${stats.total_days} school day(s) recorded in this range`
                                            : "Pick a date range"}
                                    </p>
                                </div>
                            </div>

                            <div className="teacher-range-controls">
                                <label>
                                    From
                                    <input
                                        type="date"
                                        value={startDate}
                                        max={endDate || today}
                                        onChange={(event) =>
                                            setStartDate(event.target.value)
                                        }
                                    />
                                </label>

                                <label>
                                    To
                                    <input
                                        type="date"
                                        value={endDate}
                                        min={startDate}
                                        max={today}
                                        onChange={(event) =>
                                            setEndDate(event.target.value)
                                        }
                                    />
                                </label>
                            </div>

                            {!rangeIsValid && (
                                <div className="teacher-message error" role="alert">
                                    The start date must be on or before the end date.
                                </div>
                            )}

                            <div className="teacher-table-wrapper">
                                <table className="teacher-table">
                                    <thead>
                                        <tr>
                                            <th>S/N</th>
                                            <th>Date</th>
                                            <th>Status</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {loadingAttendance && (
                                            <tr>
                                                <td colSpan="3" className="teacher-empty-state">
                                                    Loading attendance...
                                                </td>
                                            </tr>
                                        )}

                                        {!loadingAttendance && records.length === 0 && (
                                            <tr>
                                                <td colSpan="3" className="teacher-empty-state">
                                                    No attendance records in this range.
                                                </td>
                                            </tr>
                                        )}

                                        {!loadingAttendance &&
                                            records.map((record, index) => (
                                                <tr key={record.id ?? record.attendance_id ?? index}>
                                                    <td>
                                                        {(page - 1) * PAGE_SIZE + index + 1}
                                                    </td>
                                                    <td>{formatDate(record.attendance_date)}</td>
                                                    <td>
                                                        <span
                                                            className={`teacher-attendance-status ${record.status}`}
                                                        >
                                                            {capitalize(record.status)}
                                                        </span>
                                                    </td>
                                                </tr>
                                            ))}
                                    </tbody>
                                </table>
                            </div>

                            <div className="teacher-pagination">
                                <p>
                                    <CalendarCheck size={16} /> Page {page} of {totalPages}
                                </p>

                                <div>
                                    <button
                                        className="teacher-back-btn"
                                        disabled={page <= 1 || loadingAttendance}
                                        onClick={() => setPage((value) => value - 1)}
                                    >
                                        Previous
                                    </button>{" "}
                                    <button
                                        className="teacher-back-btn"
                                        disabled={page >= totalPages || loadingAttendance}
                                        onClick={() => setPage((value) => value + 1)}
                                    >
                                        Next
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

export default TeacherViewStudent;