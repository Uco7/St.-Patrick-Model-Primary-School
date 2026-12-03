import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    ArrowLeft,
    GraduationCap,
    CalendarDays,
    BookOpen,
    Award,
    Clock,
    History,
    UserRound,
    Hash,
    AlertCircle
} from "lucide-react";

import {
    fetchStudentById,
    fetchStudentGraduationHistory,
    clearStudentGraduationHistory
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentGraduationHistory.css";

const getInitials = (name) =>
    (name || "")
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?";

const formatDate = (date) => {
    if (!date) return "N/A";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "N/A";

    return parsedDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};

const StudentGraduationHistory = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        selectedStudent,
        detailsLoading,
        detailsError,
        studentGraduationHistory,
        graduationHistoryLoading,
        graduationHistoryError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // FETCH STUDENT AND GRADUATION HISTORY
    // ======================================

    useEffect(() => {
        if (!id) return;

        dispatch(fetchStudentById(id));
        dispatch(fetchStudentGraduationHistory(id));

        return () => {
            dispatch(clearStudentGraduationHistory());
        };
    }, [dispatch, id]);

    // ======================================
    // LOADING STATE
    // ======================================

    if (detailsLoading || graduationHistoryLoading) {
        return (
            <AdminLayout>
                <div className="grad-page">
                    <div className="grad-state-card">
                        <div className="grad-spinner" />
                        <p>Loading student graduation history...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    // ======================================
    // ERROR STATE
    // ======================================

    if (detailsError || graduationHistoryError) {
        return (
            <AdminLayout>
                <div className="grad-page">

                    <div className="grad-header">
                        <div>
                            <h2>Student Graduation History</h2>
                            <p>
                                View the student's graduation records and
                                academic history.
                            </p>
                        </div>

                        <button
                            type="button"
                            className="grad-back-btn"
                            onClick={() => navigate(-1)}
                        >
                            <ArrowLeft size={17} />
                            Back
                        </button>
                    </div>

                    <div className="grad-error">
                        <AlertCircle size={20} />
                        <p>{detailsError || graduationHistoryError}</p>
                    </div>

                </div>
            </AdminLayout>
        );
    }

    // ======================================
    // STUDENT INFORMATION
    // ======================================

    const student = selectedStudent?.student || selectedStudent;

    const graduationRecords = studentGraduationHistory || [];

    const hasGraduated = graduationRecords.length > 0;

    return (
        <AdminLayout>

            <div className="grad-page">

                {/* PAGE HEADER */}

                <div className="grad-header">

                    <div>
                        <h2>Student Graduation History</h2>

                        <p>
                            View the student's graduation records and academic history.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="grad-back-btn"
                        onClick={() => navigate(-1)}
                    >
                        <ArrowLeft size={17} />
                        Back to Student
                    </button>

                </div>

                {/* STUDENT PROFILE */}

                <section className="grad-profile-card">

                    <div className="grad-profile-banner" />

                    <div className="grad-profile-body">

                        <div className="grad-avatar">
                            {getInitials(student?.full_name)}
                        </div>

                        <div className="grad-profile-heading">
                            <h3>{student?.full_name || "Student Name"}</h3>

                            <span
                                className={`grad-badge ${hasGraduated ? "graduated" : "pending"}`}
                            >
                                {hasGraduated ? "Graduated" : "Not Yet Graduated"}
                            </span>
                        </div>

                    </div>

                    <div className="grad-info-grid">

                        <div className="grad-info-item">
                            <div className="grad-info-icon">
                                <Hash size={18} />
                            </div>

                            <div className="grad-info-text">
                                <div className="grad-info-label">Admission Number</div>
                                <div className="grad-info-value">
                                    {student?.admission_number || "N/A"}
                                </div>
                            </div>
                        </div>

                        <div className="grad-info-item">
                            <div className="grad-info-icon">
                                <GraduationCap size={18} />
                            </div>

                            <div className="grad-info-text">
                                <div className="grad-info-label">Current Class</div>
                                <div className="grad-info-value">
                                    {student?.class_name || "N/A"}
                                </div>
                            </div>
                        </div>

                        <div className="grad-info-item">
                            <div className="grad-info-icon">
                                <UserRound size={18} />
                            </div>

                            <div className="grad-info-text">
                                <div className="grad-info-label">Gender</div>
                                <div className="grad-info-value">
                                    {student?.gender || "N/A"}
                                </div>
                            </div>
                        </div>

                    </div>

                </section>

                {/* GRADUATION SUMMARY */}

                <div className="grad-summary-grid">

                    <div className="grad-summary-card">

                        <div className="grad-summary-icon">
                            <History size={22} />
                        </div>

                        <div>
                            <p>Total Graduation Records</p>
                            <h3>{graduationRecords.length}</h3>
                        </div>

                    </div>

                    <div className="grad-summary-card">

                        <div
                            className={`grad-summary-icon ${hasGraduated ? "" : "pending"}`}
                        >
                            <Award size={22} />
                        </div>

                        <div>
                            <p>Graduation Status</p>
                            <h3>
                                {hasGraduated
                                    ? "Graduated"
                                    : "Not Yet Graduated"}
                            </h3>
                        </div>

                    </div>

                </div>

                {/* GRADUATION RECORDS */}

                <section className="grad-records-card">

                    <div className="grad-records-header">

                        <div>
                            <h3>Graduation Records</h3>
                            <p>
                                A record of the student's completed school graduations.
                            </p>
                        </div>

                        <div className="grad-records-icon">
                            <GraduationCap size={22} />
                        </div>

                    </div>

                    {graduationRecords.length > 0 ? (

                        <div className="grad-timeline">

                            {graduationRecords.map((record, index) => (

                                <div
                                    className="grad-record"
                                    key={record.id || index}
                                >

                                    <div className="grad-record-icon">
                                        <Award size={20} />
                                    </div>

                                    <div className="grad-record-body">

                                        <div className="grad-record-top">
                                            <h4>
                                                {record.class_name ||
                                                    record.graduated_class ||
                                                    "Graduation"}
                                            </h4>

                                            <span className="grad-badge graduated">
                                                {record.status || "Graduated"}
                                            </span>
                                        </div>

                                        <div className="grad-record-details">

                                            <div className="grad-record-detail">
                                                <CalendarDays size={16} />

                                                <div>
                                                    <div className="grad-info-label">
                                                        Academic Year
                                                    </div>
                                                    <div className="grad-record-value">
                                                        {record.academic_year || "N/A"}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grad-record-detail">
                                                <Clock size={16} />

                                                <div>
                                                    <div className="grad-info-label">
                                                        Graduation Date
                                                    </div>
                                                    <div className="grad-record-value">
                                                        {formatDate(record.graduation_date)}
                                                    </div>
                                                </div>
                                            </div>

                                            <div className="grad-record-detail">
                                                <BookOpen size={16} />

                                                <div>
                                                    <div className="grad-info-label">
                                                        Status
                                                    </div>
                                                    <div className="grad-record-value">
                                                        {record.status || "Graduated"}
                                                    </div>
                                                </div>
                                            </div>

                                        </div>

                                        {(record.remarks || record.remark) && (
                                            <p className="grad-record-remarks">
                                                {record.remarks || record.remark}
                                            </p>
                                        )}

                                    </div>

                                </div>

                            ))}

                        </div>

                    ) : (

                        <div className="grad-empty">

                            <div className="grad-empty-icon">
                                <UserRound size={28} />
                            </div>

                            <h3>No Graduation Records</h3>

                            <p>
                                There are currently no graduation records
                                available for this student.
                            </p>

                        </div>

                    )}

                </section>

            </div>

        </AdminLayout>
    );
};

export default StudentGraduationHistory;