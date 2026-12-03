import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import TeacherLayout from "../../components/TeacherLayout";

import {
    Users,
    GraduationCap,
    ClipboardCheck,
    FileUp,
    CalendarCheck,
    BookOpen,
    Clock,
    ArrowRight,
    Bell,
    CheckCircle,
    AlertCircle
} from "lucide-react";

import {
    formatDate,
    getApiMessage,
    getAssignedClasses,
    getClassAttendance,
    getMySubmissions,
    getTodayInLagos
} from "../../services/teacher/teacherService";

import { fetchMyStudentsThunk } from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortal.css";

const quickActions = [
    {
        title: "Mark Attendance",
        description: "Record daily student attendance",
        icon: CalendarCheck,
        path: "/teacher/attendance"
    },
    {
        title: "Upload Results",
        description: "Enter student examination scores",
        icon: FileUp,
        path: "/teacher/upload-results"
    },
    {
        title: "View My Students",
        description: "See students in your classes",
        icon: Users,
        path: "/teacher/my-class"
    },
    {
        title: "Result Submissions",
        description: "Review your submitted results",
        icon: BookOpen,
        path: "/teacher/result-submissions"
    },
    {
        title: "Approved Results",
        description: "View approved results for your class",
        icon: CheckCircle,
        path: "/teacher/approved-results"
    }
];

const relativeDate = (value) => {
    if (!value) return "-";

    const date = new Date(value);

    if (Number.isNaN(date.getTime())) return "-";

    const days = Math.floor(
        (new Date().setHours(0, 0, 0, 0) -
            new Date(date).setHours(0, 0, 0, 0)) /
            86400000
    );

    if (days <= 0) return "Today";
    if (days === 1) return "Yesterday";

    return formatDate(value);
};

const capitalize = (text) =>
    text ? text.charAt(0).toUpperCase() + text.slice(1) : "";

// Existing stylesheet classes: submitted / pending / rejected.
const statusClass = (status) => {
    if (status === "rejected") return "rejected";
    if (status === "draft") return "pending";
    return "submitted";
};


const TeacherDashboard = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const teacher = useSelector((state) => state.teacherPortal.teacher);
    const students = useSelector((state) => state.teacherPortal.students);
    const studentsStatus = useSelector(
        (state) => state.teacherPortal.studentsStatus
    );
    const studentsError = useSelector(
        (state) => state.teacherPortal.studentsError
    );

    const [submissions, setSubmissions] = useState([]);
    const [attendance, setAttendance] = useState(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState("");

    const classes = useMemo(() => getAssignedClasses(teacher), [teacher]);

    const studentsLoading =
        studentsStatus === "loading" ||
        (studentsStatus === "idle" && classes.length > 0);

    // Students are shared with other pages through the store.
    useEffect(() => {
        if (classes.length > 0) {
            dispatch(fetchMyStudentsThunk());
        }
    }, [dispatch, classes.length]);

    // Submissions and today's attendance are only needed on this page.
    useEffect(() => {
        let cancelled = false;

        const load = async () => {
            const today = getTodayInLagos();

            const results = await Promise.allSettled([
                getMySubmissions(),
                ...classes.map((schoolClass) =>
                    getClassAttendance({
                        class_id: schoolClass.class_id,
                        attendance_date: today
                    })
                )
            ]);

            if (cancelled) return;

            const [submissionsResult, ...attendanceResults] = results;

            const errors = [];

            if (submissionsResult.status === "fulfilled") {
                setSubmissions(submissionsResult.value);
            } else {
                errors.push(
                    getApiMessage(
                        submissionsResult.reason,
                        "Could not load your result submissions."
                    )
                );
            }

            // Combine today's attendance across all assigned classes.
            let total = 0;
            let present = 0;
            let marked = 0;

            for (const result of attendanceResults) {
                if (result.status !== "fulfilled") continue;

                for (const student of result.value.students) {
                    total += 1;

                    if (student.status) marked += 1;

                    if (
                        student.status === "present" ||
                        student.status === "late"
                    ) {
                        present += 1;
                    }
                }
            }

            setAttendance({ total, present, marked });
            setLoadError(errors[0] || "");
            setLoading(false);
        };

        load();

        return () => {
            cancelled = true;
        };
    }, [classes]);

    const pendingResults = submissions.filter(
        (item) => item.status === "draft" || item.status === "rejected"
    ).length;

    const dashboardStats = [
        {
            title: "My Students",
            value: studentsLoading ? "..." : students.length,
            description: "Students in assigned classes",
            icon: Users,
            color: "green"
        },
        {
            title: "My Classes",
            value: classes.length,
            description: "Assigned classes",
            icon: GraduationCap,
            color: "orange"
        },
        {
            title: "Attendance Today",
            value:
                loading || !attendance
                    ? "..."
                    : attendance.marked === 0
                        ? "Not marked"
                        : `${attendance.present}/${attendance.total}`,
            description: "Students present today",
            icon: ClipboardCheck,
            color: "blue"
        },
        {
            title: "Pending Results",
            value: loading ? "..." : pendingResults,
            description: "Drafts and rejected results to finish",
            icon: FileUp,
            color: "purple"
        }
    ];

    const myClasses = classes.map((schoolClass) => ({
        name: schoolClass.class_name,
        students: students.filter(
            (student) => student.class_id === schoolClass.class_id
        ).length,
        subjects: (teacher?.class_assignments || [])
            .filter(
                (assignment) => assignment.class_id === schoolClass.class_id
            )
            .map((assignment) => assignment.subject_name)
    }));

    const recentActivities = submissions.slice(0, 5);

    const errorMessage = loadError || studentsError;

    return (
        <TeacherLayout>

            <div className="teacher-dashboard">

                {/* Welcome Section */}
                <div className="teacher-welcome-section">
                    <div>
                        <h1>
                            Welcome Back
                            {teacher?.full_name ? `, ${teacher.full_name}` : ""}!
                        </h1>
                        <p>
                            Here's an overview of your classes and
                            teaching activities.
                        </p>
                    </div>

                    <div className="teacher-date">
                        <CalendarCheck size={17} />
                        <span>{new Date().toLocaleDateString("en-GB", {
                            day: "numeric",
                            month: "long",
                            year: "numeric"
                        })}</span>
                    </div>
                </div>

                {errorMessage && (
                    <div className="teacher-message error" role="alert">
                        Some information could not be loaded: {errorMessage}
                    </div>
                )}

                {/* Statistics */}
                <div className="teacher-stats-grid">

                    {dashboardStats.map((stat, index) => {
                        const Icon = stat.icon;

                        return (
                            <div
                                className="teacher-stat-card"
                                key={index}
                            >
                                <div className={`teacher-stat-icon ${stat.color}`}>
                                    <Icon size={23} />
                                </div>

                                <div className="teacher-stat-info">
                                    <p>{stat.title}</p>
                                    <h2>{stat.value}</h2>
                                    <span>{stat.description}</span>
                                </div>
                            </div>
                        );
                    })}

                </div>

                {/* Quick Actions */}
                <div className="teacher-section-heading">
                    <div>
                        <h2>Quick Actions</h2>
                        <p>Common classroom activities</p>
                    </div>
                </div>

                <div className="teacher-quick-actions">

                    {quickActions.map((action, index) => {
                        const Icon = action.icon;

                        return (
                            <button
                                className="teacher-action-card"
                                key={index}
                                onClick={() => navigate(action.path)}
                            >
                                <div className="teacher-action-icon">
                                    <Icon size={25} />
                                </div>

                                <div>
                                    <h3>{action.title}</h3>
                                    <p>{action.description}</p>
                                </div>

                                <ArrowRight
                                    size={19}
                                    className="teacher-action-arrow"
                                />
                            </button>
                        );
                    })}

                </div>

                {/* Lower Dashboard Sections */}
                <div className="teacher-dashboard-bottom">

                    {/* My Classes */}
                    <div className="teacher-dashboard-panel">

                        <div className="teacher-panel-heading">
                            <div>
                                <h2>My Classes</h2>
                                <p>Your assigned classes</p>
                            </div>

                            <button
                                onClick={() => navigate("/teacher/my-class")}
                            >
                                View All <ArrowRight size={15} />
                            </button>
                        </div>

                        <div className="teacher-class-list">

                            {myClasses.length === 0 && (
                                <p className="teacher-empty-state">
                                    No classes have been assigned to you yet.
                                </p>
                            )}

                            {myClasses.map((classItem, index) => (
                                <div
                                    className="teacher-class-item"
                                    key={index}
                                >
                                    <div className="teacher-class-icon">
                                        <GraduationCap size={22} />
                                    </div>

                                    <div className="teacher-class-details">
                                        <h3>{classItem.name}</h3>

                                        <p>
                                            {studentsLoading
                                                ? "Loading students..."
                                                : `${classItem.students} Students`}
                                        </p>

                                        <div className="teacher-class-subjects">
                                            {classItem.subjects.join(" • ")}
                                        </div>
                                    </div>
                                </div>
                            ))}

                        </div>

                    </div>

                    {/* Recent Activities */}
                    <div className="teacher-dashboard-panel">

                        <div className="teacher-panel-heading">
                            <div>
                                <h2>Recent Result Activities</h2>
                                <p>Your latest result submissions</p>
                            </div>
                        </div>

                        <div className="teacher-activity-list">

                            {!loading && recentActivities.length === 0 && (
                                <p className="teacher-empty-state">
                                    No result activity yet.
                                </p>
                            )}

                            {recentActivities.map((activity) => (
                                <div
                                    className="teacher-activity-item"
                                    key={activity.submission_id}
                                >
                                    <div className="teacher-activity-icon">
                                        {activity.status === "rejected" ? (
                                            <AlertCircle size={19} />
                                        ) : activity.status === "draft" ? (
                                            <Clock size={19} />
                                        ) : (
                                            <CheckCircle size={19} />
                                        )}
                                    </div>

                                    <div className="teacher-activity-details">
                                        <h3>{activity.subject_name} results</h3>
                                        <p>
                                            {activity.class_name} •{" "}
                                            {relativeDate(
                                                activity.submitted_at ||
                                                activity.created_at
                                            )}
                                        </p>
                                    </div>

                                    <span className={`teacher-activity-status ${
                                        statusClass(activity.status)
                                    }`}>
                                        {capitalize(activity.status)}
                                    </span>
                                </div>
                            ))}

                        </div>

                    </div>

                </div>

                {/* Notice */}
                <div className="teacher-dashboard-notice">
                    <div className="teacher-notice-icon">
                        <Bell size={22} />
                    </div>

                    <div>
                        <h3>Important Reminder</h3>
                        <p>
                            Ensure that all student results are entered
                            and submitted for review before the end of
                            the academic term.
                        </p>
                    </div>
                </div>

            </div>

        </TeacherLayout>
    );
};

export default TeacherDashboard;