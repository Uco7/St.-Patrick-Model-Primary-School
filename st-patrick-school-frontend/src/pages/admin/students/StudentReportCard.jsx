
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    ArrowLeft,
    Download,
    FileText,
    GraduationCap
} from "lucide-react";

import {
    fetchAdminStudentReportCard,
    clearStudentReportCard
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentManagement.css";

// Temporary: this is the academic period ID we tested successfully.
const ACADEMIC_PERIOD_ID = 1;

const StudentReportCard = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    const {
        studentReportCard,
        reportCardLoading,
        reportCardError
    } = useSelector((state) => state.studentManagement);

    // Fetch the student's real report card.
    useEffect(() => {
        dispatch(
            fetchAdminStudentReportCard({
                studentId: id,
                academicPeriodId: ACADEMIC_PERIOD_ID
            })
        );

        return () => {
            dispatch(clearStudentReportCard());
        };
    }, [dispatch, id]);

    const student = studentReportCard?.student;
    const summary = studentReportCard?.summary;
    const subjects = studentReportCard?.subjects || [];
    const attendance = studentReportCard?.attendance;
    const teacherComment = studentReportCard?.teacher_comment;

    const academicYear = subjects[0]?.academic_year || "—";
    const term = subjects[0]?.term || "—";

    const getGradeClass = (grade) => {
        if (grade === "A") return "report-grade-a";
        if (grade === "B") return "report-grade-b";
        if (grade === "C") return "report-grade-c";

        return "report-grade-other";
    };

    const formatScore = (score) => {
        const value = Number(score);

        return Number.isFinite(value) ? value : 0;
    };

    return (
        <AdminLayout>
            <div className="student-management">

                {/* Page Header */}
                <div className="student-page-header">
                    <div>
                        <h1>Student Report Card</h1>
                        <p>Academic performance and subject results.</p>
                    </div>

                    <button
                        className="student-statistics-btn"
                        onClick={() => navigate(`/admin/students/${id}`)}
                    >
                        <ArrowLeft size={18} />
                        Back to Student
                    </button>
                </div>

                {/* Loading */}
                {reportCardLoading && (
                    <div className="student-details-card">
                        <p>Loading student report card...</p>
                    </div>
                )}

                {/* Error */}
                {!reportCardLoading && reportCardError && (
                    <div className="student-details-card">
                        <p>{reportCardError}</p>
                    </div>
                )}

                {/* Report Card */}
                {!reportCardLoading && !reportCardError && student && (
                    <>
                        {/* Student Information */}
                        <div className="student-details-card">
                            <div className="student-details-heading">
                                <GraduationCap size={20} />
                                <h2>Student Information</h2>
                            </div>

                            <div className="student-details-grid">
                                <div>
                                    <label>Student Name</label>
                                    <p>{student.full_name || "—"}</p>
                                </div>

                                <div>
                                    <label>Admission Number</label>
                                    <p>{student.admission_number || "—"}</p>
                                </div>

                                <div>
                                    <label>Class</label>
                                    <p>{student.class_name || "—"}</p>
                                </div>

                                <div>
                                    <label>Academic Year</label>
                                    <p>{academicYear}</p>
                                </div>

                                <div>
                                    <label>Academic Term</label>
                                    <p>{term}</p>
                                </div>
                            </div>
                        </div>

                        {/* Performance Summary */}
                        <div className="report-summary-grid">
                            <div className="report-summary-card">
                                <span>Total Subjects</span>
                                <h2>{summary?.total_subjects ?? 0}</h2>
                            </div>

                            <div className="report-summary-card">
                                <span>Total Score</span>
                                <h2>
                                    {formatScore(summary?.total_obtained)}
                                </h2>
                            </div>

                            <div className="report-summary-card">
                                <span>Average Score</span>
                                <h2>
                                    {formatScore(summary?.average_score)}%
                                </h2>
                            </div>

                            <div className="report-summary-card">
                                <span>Overall Grade</span>
                                <h2>{summary?.overall_grade || "—"}</h2>
                            </div>
                        </div>

                        {/* Subject Results */}
                        <div className="student-records-section">
                            <div className="student-records-heading">
                                <div>
                                    <h2>Subject Performance</h2>
                                    <p>
                                        Continuous assessment and examination
                                        results.
                                    </p>
                                </div>

                                <button
                                    className="student-statistics-btn"
                                    disabled
                                    title="PDF export has not been implemented yet"
                                >
                                    <Download size={17} />
                                    PDF Coming Soon
                                </button>
                            </div>

                            <div className="student-table-wrapper">
                                <table className="student-table report-card-table">
                                    <thead>
                                        <tr>
                                            <th>Subject</th>
                                            <th>CA (40)</th>
                                            <th>Exam (60)</th>
                                            <th>Total (100)</th>
                                            <th>Grade</th>
                                            <th>Remark</th>
                                        </tr>
                                    </thead>

                                    <tbody>
                                        {subjects.length > 0 ? (
                                            subjects.map((subject) => (
                                                <tr key={subject.id}>
                                                    <td>
                                                        <strong>
                                                            {subject.subject_name}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        {formatScore(subject.ca_score)}
                                                    </td>

                                                    <td>
                                                        {formatScore(subject.exam_score)}
                                                    </td>

                                                    <td>
                                                        <strong>
                                                            {formatScore(subject.total_score)}
                                                        </strong>
                                                    </td>

                                                    <td>
                                                        <span
                                                            className={`report-grade ${getGradeClass(subject.grade)}`}
                                                        >
                                                            {subject.grade || "—"}
                                                        </span>
                                                    </td>

                                                    <td>
                                                        {subject.remark || "—"}
                                                    </td>
                                                </tr>
                                            ))
                                        ) : (
                                            <tr>
                                                <td colSpan="6">
                                                    Results are not yet available
                                                    for this academic period.
                                                </td>
                                            </tr>
                                        )}
                                    </tbody>
                                </table>
                            </div>
                        </div>

                        {/* Attendance Summary */}
                        <div className="student-details-card">
                            <div className="student-details-heading">
                                <FileText size={20} />
                                <h2>Attendance Summary</h2>
                            </div>

                            <div className="student-details-grid">
                                <div>
                                    <label>Total School Days</label>
                                    <p>{attendance?.total_school_days ?? 0}</p>
                                </div>

                                <div>
                                    <label>Days Present</label>
                                    <p>{attendance?.days_present ?? 0}</p>
                                </div>

                                <div>
                                    <label>Days Absent</label>
                                    <p>{attendance?.days_absent ?? 0}</p>
                                </div>

                                <div>
                                    <label>Days Late</label>
                                    <p>{attendance?.days_late ?? 0}</p>
                                </div>

                                <div>
                                    <label>Attendance Percentage</label>
                                    <p>
                                        {formatScore(
                                            attendance?.attendance_percentage
                                        )}%
                                    </p>
                                </div>
                            </div>
                        </div>

                        {/* General Remark */}
                        <div className="student-details-card">
                            <div className="student-details-heading">
                                <FileText size={20} />
                                <h2>General Performance</h2>
                            </div>

                            <p className="report-general-remark">
                                {summary?.overall_remark || "No general remark available."}
                            </p>

                            <div className="student-details-grid">
                                <div>
                                    <label>Class Position</label>
                                    <p>
                                        {summary?.class_position
                                            ? `${summary.class_position}${summary.position_description ? ` - ${summary.position_description}` : ""}`
                                            : summary?.position_description || "Not ranked"}
                                    </p>
                                </div>

                                <div>
                                    <label>Teacher's Comment</label>
                                    <p>
                                        {typeof teacherComment === "string"
                                            ? teacherComment
                                            : teacherComment?.comment || "No teacher comment available."}
                                    </p>
                                </div>
                            </div>
                        </div>
                    </>
                )}

                {/* Student not found */}
                {!reportCardLoading && !reportCardError && !student && (
                    <div className="student-details-card">
                        <p>Student report card information is unavailable.</p>
                    </div>
                )}

            </div>
        </AdminLayout>
    );
};

export default StudentReportCard;
