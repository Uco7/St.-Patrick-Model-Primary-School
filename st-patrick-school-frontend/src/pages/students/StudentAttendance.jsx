import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";

import {
    CalendarDays,
    CheckCircle,
    XCircle,
    Clock,
    ClipboardCheck,
    Filter
} from "lucide-react";

import { fetchMyAttendanceThunk } from "../../features/students/studentPortalSlice";

import "../../styles/studentAttendance.css";
import "../../styles/studentPortal.css";

const pad = (number) => String(number).padStart(2, "0");

// The last 12 months, newest first. value looks like "2026-11".
const buildMonthOptions = () => {
    const now = new Date();

    return Array.from({ length: 12 }, (_, index) => {
        const date = new Date(now.getFullYear(), now.getMonth() - index, 1);

        return {
            value: `${date.getFullYear()}-${pad(date.getMonth() + 1)}`,
            label: date.toLocaleString("en-US", {
                month: "long",
                year: "numeric"
            })
        };
    });
};

const getMonthRange = (value) => {
    const [year, month] = value.split("-").map(Number);
    const lastDay = new Date(year, month, 0).getDate();

    return {
        start_date: `${value}-01`,
        end_date: `${value}-${pad(lastDay)}`
    };
};

const formatDate = (date) =>
    new Date(`${date}T00:00:00`).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });

const capitalize = (text) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1) : "";


function StudentAttendance() {
    const dispatch = useDispatch();

    const { attendance, attendanceStatus, attendanceError } = useSelector(
        (state) => state.studentPortal
    );

    const monthOptions = useMemo(() => buildMonthOptions(), []);
    const [selectedMonth, setSelectedMonth] = useState(monthOptions[0].value);

    const loadAttendance = () =>
        dispatch(fetchMyAttendanceThunk(getMonthRange(selectedMonth)));

    useEffect(() => {
        dispatch(fetchMyAttendanceThunk(getMonthRange(selectedMonth)));
    }, [dispatch, selectedMonth]);

    const loading = attendanceStatus === "loading";
    const summary = attendance?.summary;
    const records = attendance?.records ?? [];

    const stat = (value) => (summary ? value : "-");

    return (
        <div className="student-attendance-page">

            {/* Page Heading */}
            <div className="student-attendance-heading">
                <div>
                    <h2>My Attendance</h2>
                    <p>View your school attendance records.</p>
                </div>

                <div className="attendance-heading-icon">
                    <CalendarDays size={28} />
                </div>
            </div>

            {/* Attendance Summary */}
            <div className="student-attendance-summary">

                <div className="student-attendance-card">
                    <div className="attendance-card-icon present-icon">
                        <CheckCircle size={23} />
                    </div>

                    <div>
                        <p>Present</p>
                        <h3>{stat(summary?.present_days)}</h3>
                    </div>
                </div>

                <div className="student-attendance-card">
                    <div className="attendance-card-icon absent-icon">
                        <XCircle size={23} />
                    </div>

                    <div>
                        <p>Absent</p>
                        <h3>{stat(summary?.absent_days)}</h3>
                    </div>
                </div>

                <div className="student-attendance-card">
                    <div className="attendance-card-icon late-icon">
                        <Clock size={23} />
                    </div>

                    <div>
                        <p>Late</p>
                        <h3>{stat(summary?.late_days)}</h3>
                    </div>
                </div>

                <div className="student-attendance-card">
                    <div className="attendance-card-icon percentage-icon">
                        <ClipboardCheck size={23} />
                    </div>

                    <div>
                        <p>Attendance Rate</p>
                        <h3>
                            {summary ? `${summary.attendance_percentage}%` : "-"}
                        </h3>
                    </div>
                </div>

            </div>

            {/* Attendance Records */}
            <div className="student-attendance-records">

                <div className="attendance-records-header">
                    <div>
                        <h3>Attendance History</h3>
                        <p>Late days count as attended in your rate.</p>
                    </div>

                    <div className="attendance-month-filter">
                        <Filter size={17} />

                        <select
                            value={selectedMonth}
                            onChange={(event) =>
                                setSelectedMonth(event.target.value)
                            }
                            aria-label="Select month"
                        >
                            {monthOptions.map((option) => (
                                <option key={option.value} value={option.value}>
                                    {option.label}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {attendanceStatus === "error" ? (
                    <div className="student-portal-state error" role="alert">
                        <p>{attendanceError}</p>
                        <button type="button" onClick={loadAttendance}>
                            Try again
                        </button>
                    </div>
                ) : (
                    <div className="student-attendance-table-wrapper">
                        <table className="student-attendance-table">
                            <thead>
                                <tr>
                                    <th>Date</th>
                                    <th>Day</th>
                                    <th>Status</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading && records.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan="3"
                                            className="attendance-empty-message"
                                        >
                                            Loading attendance...
                                        </td>
                                    </tr>
                                ) : records.length > 0 ? (
                                    records.map((record) => (
                                        <tr key={record.id}>
                                            <td>{formatDate(record.attendance_date)}</td>
                                            <td>{record.day}</td>
                                            <td>
                                                <span
                                                    className={`attendance-status ${record.status}`}
                                                >
                                                    {capitalize(record.status)}
                                                </span>
                                            </td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr>
                                        <td
                                            colSpan="3"
                                            className="attendance-empty-message"
                                        >
                                            No attendance records available
                                            for this month.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                )}

            </div>

        </div>
    );
}

export default StudentAttendance;