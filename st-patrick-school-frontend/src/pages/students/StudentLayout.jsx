import { useEffect, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Link, Navigate, Outlet, useLocation, useNavigate } from "react-router-dom";

import {
    LayoutDashboard,
    CalendarCheck,
    GraduationCap,
    BookOpen,
    Bell,
    UserRound,
    LogOut,
    Menu,
    X,
    School
} from "lucide-react";

import {
    fetchStudentProfileThunk,
    studentLogoutThunk
} from "../../features/students/studentPortalSlice";

import "../../styles/studentDashboard.css";
import "../../styles/studentPortal.css";

const navigationItems = [
    { label: "Dashboard", icon: LayoutDashboard, path: "/student/dashboard" },
    { label: "My Attendance", icon: CalendarCheck, path: "/student/attendance" },
    { label: "My Results", icon: GraduationCap, path: "/student/results" },
    { label: "My Timetable", icon: BookOpen, path: "/student/timetable" },
    { label: "School Notices", icon: Bell, path: "/student/notices" },
    { label: "My Profile", icon: UserRound, path: "/student/profile" }
];

const pageTitles = {
    "/student/dashboard": ["Student Dashboard", "Welcome to your school portal"],
    "/student/attendance": ["My Attendance", "Your school attendance records"],
    "/student/results": ["My Results", "Your academic performance"]
};

/*
 * Layout and login guard for every /student/* page.
 * Child pages render inside <Outlet />.
 */
function StudentLayout() {
    const dispatch = useDispatch();
    const navigate = useNavigate();
    const location = useLocation();

    const { student, authChecked } = useSelector(
        (state) => state.studentPortal
    );

    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (!authChecked) {
            dispatch(fetchStudentProfileThunk());
        }
    }, [dispatch, authChecked]);

    const handleLogout = async () => {
        await dispatch(studentLogoutThunk());
        navigate("/student/login", { replace: true });
    };

    if (!authChecked) {
        return (
            <div className="student-portal-fullscreen" role="status">
                Loading your portal...
            </div>
        );
    }

    if (!student) {
        return <Navigate to="/student/login" replace />;
    }

    const [title, subtitle] =
        pageTitles[location.pathname] || ["Student Portal", "St. Patrick Model Primary School"];

    return (
        <div className="student-layout">

            {/* Sidebar */}
            <aside
                className={`student-sidebar ${
                    sidebarOpen ? "student-sidebar-open" : ""
                }`}
            >

                <div className="student-school-brand">

                    <div className="student-school-logo">
                        <School size={28} />
                    </div>

                    <div>
                        <h3>St. Patrick</h3>
                        <p>Model Primary School</p>
                    </div>

                    <button
                        className="student-close-sidebar"
                        onClick={() => setSidebarOpen(false)}
                        aria-label="Close sidebar"
                    >
                        <X size={20} />
                    </button>

                </div>

                <div className="student-sidebar-heading">
                    STUDENT MENU
                </div>

                <nav className="student-navigation">

                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <Link
                                to={item.path}
                                key={item.label}
                                className={
                                    location.pathname === item.path
                                        ? "student-nav-active"
                                        : ""
                                }
                                onClick={() => setSidebarOpen(false)}
                            >
                                <Icon size={19} />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}

                </nav>

                <div className="student-sidebar-bottom">

                    <button type="button" onClick={handleLogout}>
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>

                </div>

            </aside>

            {/* Mobile sidebar overlay */}
            {sidebarOpen && (
                <button
                    className="student-sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Close navigation"
                />
            )}

            {/* Main area */}
            <main className="student-main">

                <header className="student-topbar">

                    <button
                        className="student-menu-button"
                        onClick={() => setSidebarOpen(true)}
                        aria-label="Open navigation"
                    >
                        <Menu size={23} />
                    </button>

                    <div className="student-topbar-title">
                        <h3>{title}</h3>
                        <p>{subtitle}</p>
                    </div>

                    <div className="student-topbar-profile">

                        <div className="student-avatar">
                            <UserRound size={21} />
                        </div>

                        <div>
                            <strong>{student.full_name}</strong>
                            <span>{student.class_name}</span>
                        </div>

                    </div>

                </header>

                <Outlet />

            </main>

        </div>
    );
}

export default StudentLayout;