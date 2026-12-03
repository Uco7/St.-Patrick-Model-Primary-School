import { useNavigate } from "react-router-dom";

import {
    ArrowLeft,
    Users,
    UserCheck,
    UserRound,
    BookOpen,
    GraduationCap,
    Activity
} from "lucide-react";

import AdminLayout from "../../../components/AdminLayout";
import "../../../styles/teacherManagement.css";

function TeacherStatistics() {
    const navigate = useNavigate();

    // Temporary statistics
    const overview = {
        totalTeachers: 24,
        activeTeachers: 18,
        suspendedTeachers: 2,
        retiredTeachers: 2,
        transferredTeachers: 2,
        maleTeachers: 10,
        femaleTeachers: 14
    };

    const statusStatistics = [
        { label: "Active", value: 18, color: "#287044" },
        { label: "Suspended", value: 2, color: "#d18a35" },
        { label: "Retired", value: 2, color: "#7955a7" },
        { label: "Transferred", value: 2, color: "#456b9c" }
    ];

    const classStatistics = [
        { className: "Primary 1", total: 4 },
        { className: "Primary 2", total: 3 },
        { className: "Primary 3", total: 5 },
        { className: "Primary 4", total: 4 },
        { className: "Primary 5", total: 3 },
        { className: "Primary 6", total: 5 }
    ];

    const subjectStatistics = [
        { subject: "Mathematics", total: 8 },
        { subject: "English", total: 7 },
        { subject: "Basic Science", total: 4 },
        { subject: "Social Studies", total: 3 },
        { subject: "Computer Studies", total: 2 }
    ];

    const maximumClassTeachers = Math.max(
        ...classStatistics.map((item) => item.total)
    );

    const maximumSubjectTeachers = Math.max(
        ...subjectStatistics.map((item) => item.total)
    );

    // Share of all teachers, as a whole-number percentage
    const percentage = (value) =>
        Math.round((value / overview.totalTeachers) * 100);

    return (
        <AdminLayout>
            <div className="teacher-management-page">

                {/* Page Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Teacher Statistics</h2>
                        <p>Overview of teacher distribution and account status.</p>
                    </div>

                    <button
                        type="button"
                        className="teacher-back-btn"
                        onClick={() => navigate("/admin/teachers")}
                    >
                        <ArrowLeft size={17} />
                        Back to Teachers
                    </button>
                </div>

                {/* Overview Cards */}
                <div className="teacher-statistics-grid">

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon green">
                            <Users size={23} />
                        </div>
                        <div>
                            <p>Total Teachers</p>
                            <h3>{overview.totalTeachers}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon blue">
                            <UserCheck size={23} />
                        </div>
                        <div>
                            <p>Active Teachers</p>
                            <h3>{overview.activeTeachers}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon orange">
                            <Activity size={23} />
                        </div>
                        <div>
                            <p>Suspended Teachers</p>
                            <h3>{overview.suspendedTeachers}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon purple">
                            <GraduationCap size={23} />
                        </div>
                        <div>
                            <p>Retired / Transferred</p>
                            <h3>
                                {overview.retiredTeachers +
                                    overview.transferredTeachers}
                            </h3>
                        </div>
                    </div>

                </div>

                {/* Gender + Status */}
                <div className="teacher-stat-two-col">

                    {/* Gender Statistics */}
                    <div className="teacher-stat-panel">

                        <div className="teacher-stat-panel-heading">
                            <div>
                                <h3>Teachers by Gender</h3>
                                <p>Distribution of male and female teachers.</p>
                            </div>

                            <div className="teacher-stat-panel-icon">
                                <UserRound size={20} />
                            </div>
                        </div>

                        <div className="teacher-gender-statistics">

                            <div className="teacher-gender-item">
                                <div className="teacher-gender-info">
                                    <span>Male Teachers</span>
                                    <strong>
                                        {overview.maleTeachers}
                                        <em>{percentage(overview.maleTeachers)}%</em>
                                    </strong>
                                </div>

                                <div className="teacher-progress-track">
                                    <div
                                        className="teacher-progress-fill male"
                                        style={{
                                            width: `${percentage(overview.maleTeachers)}%`
                                        }}
                                    />
                                </div>
                            </div>

                            <div className="teacher-gender-item">
                                <div className="teacher-gender-info">
                                    <span>Female Teachers</span>
                                    <strong>
                                        {overview.femaleTeachers}
                                        <em>{percentage(overview.femaleTeachers)}%</em>
                                    </strong>
                                </div>

                                <div className="teacher-progress-track">
                                    <div
                                        className="teacher-progress-fill female"
                                        style={{
                                            width: `${percentage(overview.femaleTeachers)}%`
                                        }}
                                    />
                                </div>
                            </div>

                        </div>
                    </div>

                    {/* Status Statistics */}
                    <div className="teacher-stat-panel">

                        <div className="teacher-stat-panel-heading">
                            <div>
                                <h3>Teachers by Status</h3>
                                <p>Current status of registered teachers.</p>
                            </div>

                            <div className="teacher-stat-panel-icon">
                                <Activity size={20} />
                            </div>
                        </div>

                        <div className="teacher-status-statistics">
                            {statusStatistics.map((item) => (
                                <div className="teacher-status-stat-row" key={item.label}>

                                    <div className="teacher-status-stat-info">
                                        <span>
                                            <i style={{ background: item.color }} />
                                            {item.label}
                                        </span>

                                        <strong>
                                            {item.value}
                                            <em>{percentage(item.value)}%</em>
                                        </strong>
                                    </div>

                                    <div className="teacher-progress-track">
                                        <div
                                            className="teacher-progress-fill"
                                            style={{
                                                width: `${percentage(item.value)}%`,
                                                background: item.color
                                            }}
                                        />
                                    </div>

                                </div>
                            ))}
                        </div>
                    </div>

                </div>

                {/* Class and Subject Statistics */}
                <div className="teacher-stat-two-col">

                    {/* Class Statistics */}
                    <div className="teacher-stat-panel">

                        <div className="teacher-stat-panel-heading">
                            <div>
                                <h3>Teachers by Class</h3>
                                <p>Teacher distribution across classes.</p>
                            </div>

                            <div className="teacher-stat-panel-icon">
                                <Users size={20} />
                            </div>
                        </div>

                        <div className="teacher-bar-statistics">
                            {classStatistics.map((item) => (
                                <div className="teacher-bar-row" key={item.className}>

                                    <span>{item.className}</span>

                                    <div className="teacher-bar-track">
                                        <div
                                            className="teacher-bar-fill"
                                            style={{
                                                width: `${(item.total /
                                                    maximumClassTeachers) * 100}%`
                                            }}
                                        />
                                    </div>

                                    <strong>{item.total}</strong>

                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Subject Statistics */}
                    <div className="teacher-stat-panel">

                        <div className="teacher-stat-panel-heading">
                            <div>
                                <h3>Teachers by Subject</h3>
                                <p>Teacher distribution by subject.</p>
                            </div>

                            <div className="teacher-stat-panel-icon">
                                <BookOpen size={20} />
                            </div>
                        </div>

                        <div className="teacher-bar-statistics">
                            {subjectStatistics.map((item) => (
                                <div className="teacher-bar-row" key={item.subject}>

                                    <span>{item.subject}</span>

                                    <div className="teacher-bar-track">
                                        <div
                                            className="teacher-bar-fill subject"
                                            style={{
                                                width: `${(item.total /
                                                    maximumSubjectTeachers) * 100}%`
                                            }}
                                        />
                                    </div>

                                    <strong>{item.total}</strong>

                                </div>
                            ))}
                        </div>
                    </div>

                </div>

            </div>
        </AdminLayout>
    );
}

export default TeacherStatistics;