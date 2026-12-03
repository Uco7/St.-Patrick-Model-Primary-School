
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    ArrowLeft,
    Pencil,
    UserRound,
    GraduationCap,
    FileText,
    Award,
    CalendarDays,
    RefreshCw
} from "lucide-react";

import {
    fetchStudentById,
    clearSelectedStudent
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentManagement.css";

const ViewStudent = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        selectedStudent,
        detailsLoading,
        detailsError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // FETCH STUDENT DETAILS
    // ======================================

    useEffect(() => {
        dispatch(fetchStudentById(id));

        return () => {
            dispatch(clearSelectedStudent());
        };
    }, [dispatch, id]);

    // ======================================
    // FORMAT DATE
    // ======================================

    const formatDate = (date) => {
        if (!date) return "Not provided";

        const formattedDate = new Date(date);

        if (Number.isNaN(formattedDate.getTime())) {
            return "Not available";
        }

        return formattedDate.toLocaleDateString("en-NG", {
            day: "2-digit",
            month: "long",
            year: "numeric"
        });
    };

    // ======================================
    // LOADING STATE
    // ======================================

    if (detailsLoading) {
        return (
            <AdminLayout>
                <div className="student-management">
                    <div className="student-empty-state">
                        <RefreshCw size={22} />
                        <p>Loading student information...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    // ======================================
    // ERROR STATE
    // ======================================

    if (detailsError || !selectedStudent) {
        return (
            <AdminLayout>
                <div className="student-management">

                    <div className="student-page-header">
                        <div>
                            <h1>Student Details</h1>
                            <p>Unable to retrieve student information.</p>
                        </div>

                        <button
                            className="student-statistics-btn"
                            onClick={() => navigate("/admin/students")}
                        >
                            <ArrowLeft size={18} />
                            Back to Students
                        </button>
                    </div>

                    <div className="student-empty-state">
                        <p>
                            {detailsError || "Student not found."}
                        </p>

                        <button
                            onClick={() => dispatch(fetchStudentById(id))}
                        >
                            Try Again
                        </button>
                    </div>

                </div>
            </AdminLayout>
        );
    }

    const student = selectedStudent;

    return (
        <AdminLayout>
            <div className="student-management">

                {/* HEADER */}

                <div className="student-page-header">
                    <div>
                        <h1>Student Details</h1>
                        <p>
                            View the student's personal and academic information.
                        </p>
                    </div>

                    <div className="student-header-actions">

                        <button
                            className="student-statistics-btn"
                            onClick={() => navigate("/admin/students")}
                        >
                            <ArrowLeft size={18} />
                            Back to Students
                        </button>

                        <button
                            className="student-add-btn"
                            onClick={() =>
                                navigate(`/admin/students/${id}/edit`)
                            }
                        >
                            <Pencil size={17} />
                            Edit Student
                        </button>

                    </div>
                </div>

                {/* STUDENT PROFILE */}

                <div className="student-profile-card">

                    <div className="student-profile-avatar">
                        {(student.full_name || "S")
                            .charAt(0)
                            .toUpperCase()}
                    </div>

                    <div className="student-profile-info">
                        <h2>{student.full_name}</h2>

                        <p>{student.admission_number}</p>

                        <span>{student.class_name}</span>
                    </div>

                </div>

                {/* PERSONAL INFORMATION */}

                <div className="student-details-card">

                    <div className="student-details-heading">
                        <UserRound size={20} />
                        <h2>Personal Information</h2>
                    </div>

                    <div className="student-details-grid">

                        <div>
                            <label>Full Name</label>
                            <p>{student.full_name || "Not provided"}</p>
                        </div>

                        <div>
                            <label>Admission Number</label>
                            <p>
                                {student.admission_number || "Not available"}
                            </p>
                        </div>

                        <div>
                            <label>Gender</label>
                            <p>{student.gender || "Not provided"}</p>
                        </div>

                        <div>
                            <label>Date of Birth</label>
                            <p>{formatDate(student.date_of_birth)}</p>
                        </div>

                    </div>

                </div>

                {/* ACADEMIC INFORMATION */}

                <div className="student-details-card">

                    <div className="student-details-heading">
                        <GraduationCap size={20} />
                        <h2>Academic Information</h2>
                    </div>

                    <div className="student-details-grid">

                        <div>
                            <label>Current Class</label>
                            <p>{student.class_name || "Not assigned"}</p>
                        </div>

                        <div>
                            <label>Registration Date</label>
                            <p>
                                {formatDate(
                                    student.date_registered ||
                                    student.created_at
                                )}
                            </p>
                        </div>

                    </div>

                </div>

                {/* ACADEMIC RECORDS */}

                <div className="student-details-card">

                    <div className="student-details-heading">
                        <FileText size={20} />
                        <h2>Academic Records</h2>
                    </div>

                    <div className="student-academic-actions">

                        <button
                            onClick={() =>
                                navigate(
                                    `/admin/students/${id}/report-card`
                                )
                            }
                        >
                            <FileText size={19} />
                            View Report Card
                        </button>

                        <button
                            onClick={() =>
                                navigate(
                                    `/admin/students/${id}/end-of-session`
                                )
                            }
                        >
                            <CalendarDays size={19} />
                            End-of-Session Summary
                        </button>

                        <button
                            onClick={() =>
                                navigate(
                                    `/admin/students/${id}/graduation-history`
                                )
                            }
                        >
                            <Award size={19} />
                            Graduation History
                        </button>

                    </div>

                </div>

            </div>
        </AdminLayout>
    );
};

export default ViewStudent;
