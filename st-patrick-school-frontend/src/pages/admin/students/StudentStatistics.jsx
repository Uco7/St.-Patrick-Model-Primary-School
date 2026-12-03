
import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    fetchStudentGenderStatistics,
    fetchStudentsByClassStatistics,
    fetchMonthlyStudentStatistics,
    fetchStudentAgeStatistics
} from "../../../features/studentManagement/studentManagementSlice";

import {
    ArrowLeft,
    Users,
    UserRound,
    GraduationCap,
    TrendingUp,
    Mars,
    Venus
} from "lucide-react";

import "../../../styles/studentManagement.css";

const StudentStatistics = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Get statistics from Redux
    const {
        genderStatistics,
        classStatistics,
        monthlyStatistics,
        ageStatistics,

        genderStatisticsLoading,
        classStatisticsLoading,
        monthlyStatisticsLoading,
        ageStatisticsLoading,

        genderStatisticsError,
        classStatisticsError,
        monthlyStatisticsError,
        ageStatisticsError
    } = useSelector((state) => state.studentManagement);

    // Fetch all statistics when the page loads
    useEffect(() => {
        dispatch(fetchStudentGenderStatistics());
        dispatch(fetchStudentsByClassStatistics());
        dispatch(fetchMonthlyStudentStatistics());
        dispatch(fetchStudentAgeStatistics());
    }, [dispatch]);

    // Calculate gender totals
    const maleStudents =
        genderStatistics.find((item) => item.gender === "Male")
            ?.total_students_by_gender || 0;

    const femaleStudents =
        genderStatistics.find((item) => item.gender === "Female")
            ?.total_students_by_gender || 0;

    const unrecordedGender =
        genderStatistics.find((item) => item.gender === null)
            ?.total_students_by_gender || 0;

    const totalStudents = genderStatistics.reduce(
        (total, item) =>
            total + Number(item.total_students_by_gender || 0),
        0
    );

    // The school has six classes, including classes with no students
    const schoolClasses = [
        "Primary 1",
        "Primary 2",
        "Primary 3",
        "Primary 4",
        "Primary 5",
        "Primary 6"
    ];

    // Combine database results with all six school classes
    const formattedClassStatistics = schoolClasses.map((className) => {
        const classData = classStatistics.find(
            (item) => item.class_name === className
        );

        return {
            name: className,
            total: Number(classData?.total_students_in_class || 0)
        };
    });

    // Format monthly statistics
    const formattedMonthlyStatistics = [...monthlyStatistics]
        .sort((a, b) => a.month.localeCompare(b.month))
        .map((item) => ({
            month: new Date(`${item.month}-01T00:00:00`).toLocaleDateString(
                "en-NG",
                {
                    month: "long",
                    year: "numeric"
                }
            ),
            total: Number(item.total_students_registered_per_month || 0)
        }));

    // Format age statistics
    const formattedAgeStatistics = ageStatistics.map((item) => ({
        age: item.age_group,
        total: Number(item.total_students || 0)
    }));

    // Calculate maximum values for progress bars
    const maxClass = Math.max(
        1,
        ...formattedClassStatistics.map((item) => item.total)
    );

    const maxMonthly = Math.max(
        1,
        ...formattedMonthlyStatistics.map((item) => item.total)
    );

    const maxAge = Math.max(
        1,
        ...formattedAgeStatistics.map((item) => item.total)
    );

    const malePercentage =
        totalStudents > 0 ? (maleStudents / totalStudents) * 100 : 0;

    const femalePercentage =
        totalStudents > 0 ? (femaleStudents / totalStudents) * 100 : 0;

    const unrecordedPercentage =
        totalStudents > 0 ? (unrecordedGender / totalStudents) * 100 : 0;

    const overview = [
        {
            title: "Total Students",
            total: totalStudents,
            icon: Users,
            color: "green"
        },
        {
            title: "Male Students",
            total: maleStudents,
            icon: Mars,
            color: "blue"
        },
        {
            title: "Female Students",
            total: femaleStudents,
            icon: Venus,
            color: "purple"
        },
        {
            title: "Total Classes",
            total: schoolClasses.length,
            icon: GraduationCap,
            color: "orange"
        }
    ];

    return (
        <AdminLayout>
            <div className="student-management">

                {/* Page Header */}
                <div className="student-page-header">
                    <div>
                        <h2>Student Statistics</h2>
                        <p>Overview of student enrollment and distribution</p>
                    </div>

                    <button
                        className="student-statistics-btn"
                        onClick={() => navigate("/admin/students")}
                    >
                        <ArrowLeft size={18} />
                        Back to Students
                    </button>
                </div>

                {/* Overview Cards */}
                <div className="student-stats-grid">
                    {overview.map((item, index) => {
                        const Icon = item.icon;

                        return (
                            <div className="student-stat-card" key={index}>
                                <div
                                    className={`student-stat-icon ${item.color}`}
                                >
                                    <Icon size={22} />
                                </div>

                                <div>
                                    <h3>{item.total}</h3>
                                    <p>{item.title}</p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Gender Distribution */}
                <div className="student-details-card">
                    <div className="student-details-heading">
                        <h3>Gender Distribution</h3>
                        <Users size={20} />
                    </div>

                    {genderStatisticsLoading ? (
                        <p>Loading gender statistics...</p>
                    ) : genderStatisticsError ? (
                        <p>{genderStatisticsError}</p>
                    ) : (
                        <div className="student-gender-summary">

                            <div className="student-gender-item">
                                <div className="student-gender-label">
                                    <span>Male Students</span>
                                    <strong>
                                        {maleStudents} ({malePercentage.toFixed(1)}%)
                                    </strong>
                                </div>

                                <div className="student-progress-track">
                                    <div
                                        className="student-progress-fill male"
                                        style={{ width: `${malePercentage}%` }}
                                    />
                                </div>
                            </div>

                            <div className="student-gender-item">
                                <div className="student-gender-label">
                                    <span>Female Students</span>
                                    <strong>
                                        {femaleStudents} ({femalePercentage.toFixed(1)}%)
                                    </strong>
                                </div>

                                <div className="student-progress-track">
                                    <div
                                        className="student-progress-fill female"
                                        style={{ width: `${femalePercentage}%` }}
                                    />
                                </div>
                            </div>

                            <div className="student-gender-item">
                                <div className="student-gender-label">
                                    <span>Gender Not Recorded</span>
                                    <strong>
                                        {unrecordedGender} ({unrecordedPercentage.toFixed(1)}%)
                                    </strong>
                                </div>

                                <div className="student-progress-track">
                                    <div
                                        className="student-progress-fill"
                                        style={{ width: `${unrecordedPercentage}%` }}
                                    />
                                </div>
                            </div>

                        </div>
                    )}
                </div>

                {/* Students by Class */}
                <div className="student-details-card">
                    <div className="student-details-heading">
                        <h3>Students by Class</h3>
                        <GraduationCap size={20} />
                    </div>

                    {classStatisticsLoading ? (
                        <p>Loading class statistics...</p>
                    ) : classStatisticsError ? (
                        <p>{classStatisticsError}</p>
                    ) : (
                        <div className="student-statistics-list">
                            {formattedClassStatistics.map((item) => (
                                <div
                                    className="student-statistics-item"
                                    key={item.name}
                                >
                                    <div className="student-statistics-label">
                                        <span>{item.name}</span>
                                        <strong>{item.total} students</strong>
                                    </div>

                                    <div className="student-progress-track">
                                        <div
                                            className="student-progress-fill class-fill"
                                            style={{
                                                width: `${(item.total / maxClass) * 100}%`
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Monthly Enrollment */}
                <div className="student-details-card">
                    <div className="student-details-heading">
                        <h3>Monthly Student Enrollment</h3>
                        <TrendingUp size={20} />
                    </div>

                    {monthlyStatisticsLoading ? (
                        <p>Loading monthly statistics...</p>
                    ) : monthlyStatisticsError ? (
                        <p>{monthlyStatisticsError}</p>
                    ) : formattedMonthlyStatistics.length === 0 ? (
                        <p>No monthly enrollment records available.</p>
                    ) : (
                        <div className="student-statistics-list">
                            {formattedMonthlyStatistics.map((item) => (
                                <div
                                    className="student-statistics-item"
                                    key={item.month}
                                >
                                    <div className="student-statistics-label">
                                        <span>{item.month}</span>
                                        <strong>{item.total} students</strong>
                                    </div>

                                    <div className="student-progress-track">
                                        <div
                                            className="student-progress-fill monthly-fill"
                                            style={{
                                                width: `${(item.total / maxMonthly) * 100}%`
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Students by Age */}
                <div className="student-details-card">
                    <div className="student-details-heading">
                        <h3>Students by Age</h3>
                        <UserRound size={20} />
                    </div>

                    {ageStatisticsLoading ? (
                        <p>Loading age statistics...</p>
                    ) : ageStatisticsError ? (
                        <p>{ageStatisticsError}</p>
                    ) : (
                        <div className="student-statistics-list">
                            {formattedAgeStatistics.map((item) => (
                                <div
                                    className="student-statistics-item"
                                    key={item.age}
                                >
                                    <div className="student-statistics-label">
                                        <span>{item.age}</span>
                                        <strong>{item.total} students</strong>
                                    </div>

                                    <div className="student-progress-track">
                                        <div
                                            className="student-progress-fill age-fill"
                                            style={{
                                                width: `${(item.total / maxAge) * 100}%`
                                            }}
                                        />
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

            </div>
        </AdminLayout>
    );
};

export default StudentStatistics;
