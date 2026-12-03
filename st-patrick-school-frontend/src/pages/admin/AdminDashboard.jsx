
import {
    Users,
    GraduationCap,
    ClipboardCheck,
    School,
    UserPlus,
    UserRoundPlus,
    CalendarCheck,
    FileText
} from "lucide-react";

import { useEffect} from "react";
import { useNavigate } from "react-router-dom";

import { useDispatch,useSelector } from "react-redux";
import "../../styles/adminDashboard.css";
import AdminLayout from "../../components/AdminLayout";
import StatCard from "../../components/StatCard";
import QuickAction from "../../components/QuickAction";
import AttendanceToday from "../../components/AttendanceToday";
import Notices from "../../components/Notices";
import {
    fetchAdminStatistics,
    fetchDailyAttendanceSummary
} from "../../features/adminDashboard/adminDashboardSlice";



function AdminDashboard() {
    const navigate = useNavigate();
    const dispatch=useDispatch()
    const {
    statistics,
    loading,
    error,
    attendanceSummary,
    attendanceLoading,
    attendanceError
} = useSelector((state) => state.adminDashboard);
    

   

    // Fetch dashboard statistics from the backend
  useEffect(() => {
    dispatch(fetchAdminStatistics());

    dispatch(fetchDailyAttendanceSummary(
        new Intl.DateTimeFormat("en-CA", {
            timeZone: "Africa/Lagos"
        }).format(new Date())
    ));
}, [dispatch]);

    // Total students returned by the backend
    const totalStudents =
        statistics?.data?.overview?.students?.total ?? 0;
        // Total teachers returned by the backend
const totalTeachers =
    statistics?.data?.overview?.teachers?.total ?? 0;
    // Total number of classes
const totalClasses =
    statistics?.data?.studentsByClass?.length ?? 0;
  const presentToday =
    attendanceSummary?.data?.present_records ?? 0;
    const attendancePercentage =
    attendanceSummary?.data?.attendance_percentage ?? 0;

const absentToday =
    attendanceSummary?.data?.absent_records ?? 0;

const notMarkedToday =
    attendanceSummary?.data?.unmarked_records ?? 0;
    const currentMonth = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Africa/Lagos",
    year: "numeric",
    month: "2-digit"
}).format(new Date());

const newStudentsThisMonth =
    Number(
        statistics?.data?.monthlyEnrollment?.find(
            (item) => item.month === currentMonth
        )?.total_students_registered_per_month
    ) || 0;

    return (
        <AdminLayout>
            <div className="dashboard-content">

                {/* Dashboard Statistics */}
                <section className="dashboard-stats">

                    <StatCard
                        title="Total Students"
                        value={
                            loading
                                ? "Loading..."
                                : error
                                    ? "—"
                                    : totalStudents
                        }
                        icon={Users}
                    />

                   <StatCard
                        title="Total Teachers"
                        value={
                            loading
                                ? "Loading..."
                                : error
                                    ? "—"
                                    : totalTeachers
                        }
                        icon={GraduationCap}
                    />

                  <StatCard
                        title="Today Students Present "
                        value={
                            attendanceLoading
                                ? "Loading..."
                                : attendanceError
                                    ? "—"
                                    : presentToday
                        }
                        icon={ClipboardCheck}
                    />
                    <StatCard
                        title="New Students This Month"
                        value={
                            loading
                                ? "Loading..."
                                : error
                                    ? "—"
                                    : newStudentsThisMonth
                        }
                        icon={School}
                    />

                    

                </section>

                {/* Display dashboard error */}
                {error && (
                    <p className="dashboard-error">
                        {error}
                    </p>
                )}

                {/* Quick Actions */}
                <section className="dashboard-section">

                    <h3>Quick Actions</h3>

                    <div className="quick-actions-grid">

                        <QuickAction
                            title="Register Student"
                            description="Add a new student"
                            icon={UserPlus}
                            onClick={() =>
                                navigate("/admin/students/register")
                            }
                        />

                        <QuickAction
                            title="Add Teacher"
                            description="Register a teacher"
                            icon={UserRoundPlus}
                            onClick={() =>
                                navigate("/admin/teachers/register")
                            }
                        />

                        <QuickAction
                            title="Record Attendance"
                            description="Mark student attendance"
                            icon={CalendarCheck}
                            onClick={() =>
                                navigate("/admin/attendance")
                            }
                        />

                        <QuickAction
                            title="Enter Results"
                            description="Manage student results"
                            icon={FileText}
                            onClick={() =>
                                navigate("/admin/results")
                            }
                        />

                    </div>

                </section>

                {/* Attendance and Notices */}
                <section className="dashboard-bottom">
                    <AttendanceToday
                        present={
                            attendanceLoading
                                ? "Loading..."
                                : attendanceError
                                    ? "—"
                                    : attendanceSummary?.data?.present_records ?? 0
                        }
                        absent={
                            attendanceLoading
                                ? "Loading..."
                                : attendanceError
                                    ? "—"
                                    : attendanceSummary?.data?.absent_records ?? 0
                        }
                        notMarked={
                            attendanceLoading
                                ? "Loading..."
                                : attendanceError
                                    ? "—"
                                    : attendanceSummary?.data?.unmarked_records ?? 0
                        }
                    />
                    
                        <div className="dashboard-panel">
                            <div className="panel-heading">
                                <h3>Attendance Percentage</h3>
                                <p>Today's overall school attendance</p>
                            </div>

                            <h2 className="attendance-percentage-value">
                                {attendanceLoading
                                    ? "Loading..."
                                    : attendanceError
                                        ? "—"
                                        : `${attendancePercentage}%`}
                            </h2>

                            <div className="attendance-progress">
                                <div
                                    className="attendance-progress-fill"
                                    style={{
                                        width: `${attendanceLoading || attendanceError
                                            ? 0
                                            : attendancePercentage}%`
                                    }}
                                />
                            </div>
                        </div>



                    <Notices notices={[]} />

                </section>

            </div>
        </AdminLayout>
    );
}

export default AdminDashboard;
