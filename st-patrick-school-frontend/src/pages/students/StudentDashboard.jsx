import { useSelector } from "react-redux";
import { Link } from "react-router-dom";

import {
    CalendarCheck,
    GraduationCap,
    BookOpen,
    UserRound,
    ClipboardList
} from "lucide-react";

import "../../styles/studentDashboard.css";

/*
 * Dashboard content only. The sidebar, topbar and login check live in
 * StudentLayout, which renders this page through <Outlet />.
 */
function StudentDashboard() {
    const student = useSelector((state) => state.studentPortal.student);

    if (!student) return null;

    return (
        <div className="student-dashboard-content">

            {/* Welcome section */}
            <section className="student-welcome-section">

                <div>
                    <h2>Welcome, {student.full_name}!</h2>

                    <p>
                        This is your personal school dashboard.
                        Here you can view your attendance, results
                        and school information.
                    </p>
                </div>

                <div className="student-welcome-icon">
                    <GraduationCap size={55} />
                </div>

            </section>

            {/* Student information */}
            <section className="student-information-card">

                <div className="student-information-heading">
                    <UserRound size={21} />
                    <h3>My Information</h3>
                </div>

                <div className="student-information-grid">

                    <div>
                        <span>Full Name</span>
                        <strong>{student.full_name}</strong>
                    </div>

                    <div>
                        <span>Admission Number</span>
                        <strong>{student.admission_number}</strong>
                    </div>

                    <div>
                        <span>Class</span>
                        <strong>{student.class_name}</strong>
                    </div>

                </div>

            </section>

            {/* Quick access */}
            <section className="student-quick-access">

                <div className="student-section-heading">
                    <h3>Quick Access</h3>
                    <p>Select what you want to view.</p>
                </div>

                <div className="student-quick-access-grid">

                    <Link
                        to="/student/attendance"
                        className="student-quick-card"
                    >
                        <div className="student-quick-icon">
                            <CalendarCheck size={27} />
                        </div>

                        <h4>My Attendance</h4>

                        <p>View your daily attendance records.</p>
                    </Link>

                    <Link
                        to="/student/results"
                        className="student-quick-card"
                    >
                        <div className="student-quick-icon">
                            <GraduationCap size={27} />
                        </div>

                        <h4>My Results</h4>

                        <p>View your academic performance.</p>
                    </Link>

                    <div className="student-quick-card">
                        <div className="student-quick-icon">
                            <BookOpen size={27} />
                        </div>

                        <h4>My Timetable</h4>

                        <p>Check your class timetable.</p>
                    </div>

                    <div className="student-quick-card">
                        <div className="student-quick-icon">
                            <ClipboardList size={27} />
                        </div>

                        <h4>School Notices</h4>

                        <p>Read important school announcements.</p>
                    </div>

                </div>

            </section>

        </div>
    );
}

export default StudentDashboard;