
import { NavLink, useNavigate } from "react-router-dom";
import {
    LayoutDashboard,
    Users,
    CalendarCheck,
    ClipboardList,
    FileUp,
    FileCheck,
    UserRound,
    LogOut,
    School
} from "lucide-react";

import "../styles/teacherDashboard.css";

const TeacherLayout = ({ children }) => {
    const navigate = useNavigate();

    const navigationItems = [
        {
            name: "Dashboard",
            path: "/teacher/dashboard",
            icon: LayoutDashboard
        },
        {
            name: "My Class",
            path: "/teacher/my-class",
            icon: Users
        },
        {
            name: "Attendance",
            path: "/teacher/attendance",
            icon: CalendarCheck
        },
        {
            name: "Upload Results",
            path: "/teacher/upload-results",
            icon: FileUp
        },
        {
            name: "Result Submissions",
            path: "/teacher/result-submissions",
            icon: FileCheck
        },
        {
            name: "Rejected Results",
            path: "/teacher/rejected-results",
            icon: ClipboardList
        },
        {
            name: "My Profile",
            path: "/teacher/profile",
            icon: UserRound
        }
    ];

    return (
        <div className="teacher-layout">

            {/* Sidebar */}
            <aside className="teacher-sidebar">

                <div className="teacher-sidebar-brand">
                    <div className="teacher-school-icon">
                        <School size={25} />
                    </div>

                    <div>
                        <h2>St. Patrick</h2>
                        <p>Model Primary School</p>
                    </div>
                </div>

                <div className="teacher-sidebar-label">
                    TEACHER MENU
                </div>

                <nav className="teacher-navigation">
                    {navigationItems.map((item) => {
                        const Icon = item.icon;

                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                end={item.path === "/teacher/dashboard"}
                                className={({ isActive }) =>
                                    isActive
                                        ? "teacher-nav-link active"
                                        : "teacher-nav-link"
                                }
                            >
                                <Icon size={19} />
                                <span>{item.name}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                <div className="teacher-sidebar-footer">
                    <button
                        className="teacher-logout-btn"
                        onClick={() => navigate("/teacher/login")}
                    >
                        <LogOut size={19} />
                        <span>Logout</span>
                    </button>
                </div>

            </aside>

            {/* Main Content */}
            <main className="teacher-main">

                <header className="teacher-topbar">
                    <div>
                        <h3>Teacher Portal</h3>
                        <p>Manage your classroom activities</p>
                    </div>

                    <div className="teacher-topbar-profile">
                        <div className="teacher-profile-avatar">
                            T
                        </div>

                        <div>
                            <strong>Teacher</strong>
                            <span>School Staff</span>
                        </div>
                    </div>
                </header>

                <section className="teacher-page-content">
                    {children}
                </section>

            </main>

        </div>
    );
};

export default TeacherLayout;
