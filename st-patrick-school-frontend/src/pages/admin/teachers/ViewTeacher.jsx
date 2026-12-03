
import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    ArrowLeft,
    Pencil,
    UserRound,
    Mail,
    Phone,
    Users,
    BookOpen,
    CalendarDays,
    ShieldCheck,
    UserCheck,
    Hash
} from "lucide-react";

import AdminLayout from "../../../components/AdminLayout";
import "../../../styles/teacherManagement.css";

import {
    fetchTeacherById,
    clearSelectedTeacher
} from "../../../features/teacherManagement/teacherManagementSlice";

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

const formatDate = (date) => {
    if (!date) return "Not available";

    return new Date(date).toLocaleDateString("en-NG", {
        year: "numeric",
        month: "long",
        day: "numeric"
    });
};

function ViewTeacher() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // Get teacher details from Redux
    const {
        selectedTeacher,
        detailsLoading,
        detailsError
    } = useSelector((state) => state.teacherManagement);

    // Fetch teacher when the page opens or ID changes
    useEffect(() => {
        dispatch(fetchTeacherById(id));

        return () => {
            dispatch(clearSelectedTeacher());
        };
    }, [dispatch, id]);

    // Loading state
    if (detailsLoading) {
        return (
            <AdminLayout>
                <div className="teacher-management-page">
                    <div className="teacher-empty-state">
                        Loading teacher details...
                    </div>
                </div>
            </AdminLayout>
        );
    }

    // Error state
    if (detailsError) {
        return (
            <AdminLayout>
                <div className="teacher-management-page">

                    <div className="teacher-page-heading">
                        <div>
                            <h2>Teacher Details</h2>
                            <p>Unable to retrieve teacher information.</p>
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

                    <div className="teacher-empty-state">
                        {detailsError}
                    </div>

                </div>
            </AdminLayout>
        );
    }

    // No teacher found
    if (!selectedTeacher) {
        return (
            <AdminLayout>
                <div className="teacher-management-page">

                    <div className="teacher-page-heading">
                        <div>
                            <h2>Teacher Details</h2>
                            <p>Teacher information is unavailable.</p>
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

                    <div className="teacher-empty-state">
                        No teacher found with this ID.
                    </div>

                </div>
            </AdminLayout>
        );
    }

    const teacher = selectedTeacher;

    // Backend uses class_name
    const assignedClasses = Array.isArray(teacher.class_name)
        ? teacher.class_name
        : [];

    const assignedSubjects = Array.isArray(teacher.subjects)
        ? teacher.subjects
        : [];

    const status = teacher.status || "Unknown";

    return (
        <AdminLayout>
            <div className="teacher-management-page">

                {/* Page Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Teacher Details</h2>
                        <p>View information about this teacher.</p>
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

                {/* Profile Card */}
                <section className="teacher-profile-card">

                    <div className="teacher-profile-banner" />

                    <div className="teacher-profile-body">

                        <div className="teacher-profile-avatar">
                            {getInitials(teacher.full_name)}
                        </div>

                        <div className="teacher-profile-heading">
                            <h3>{teacher.full_name}</h3>
                            <p>{teacher.email}</p>

                            <div className="teacher-badge-row">
                                <span
                                    className={`teacher-status ${status.toLowerCase()}`}
                                >
                                    {status}
                                </span>
                            </div>
                        </div>

                        <div className="teacher-profile-actions">
                            <button
                                type="button"
                                className="teacher-edit-btn"
                                onClick={() =>
                                    navigate(`/admin/teachers/${id}/edit`)
                                }
                            >
                                <Pencil size={16} />
                                Edit Teacher
                            </button>
                        </div>

                    </div>

                </section>

                {/* Information */}
                <div className="teacher-detail-layout">

                    {/* Personal Information */}
                    <section className="teacher-info-card">

                        <h3>Personal Information</h3>

                        <div className="teacher-info-list">

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <UserRound size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Full Name
                                    </div>

                                    <div className="teacher-info-value">
                                        {teacher.full_name || "Not provided"}
                                    </div>
                                </div>
                            </div>

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <Mail size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Email Address
                                    </div>

                                    <div className="teacher-info-value">
                                        {teacher.email || "Not provided"}
                                    </div>
                                </div>
                            </div>

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <Users size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Gender
                                    </div>

                                    <div className="teacher-info-value">
                                        {teacher.gender || "Not provided"}
                                    </div>
                                </div>
                            </div>

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <Phone size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Phone Number
                                    </div>

                                    <div className="teacher-info-value">
                                        {teacher.phone || "Not provided"}
                                    </div>
                                </div>
                            </div>

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <CalendarDays size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Registration Date
                                    </div>

                                    <div className="teacher-info-value">
                                        {formatDate(teacher.created_at)}
                                    </div>
                                </div>
                            </div>

                            <div className="teacher-info-row">
                                <div className="teacher-info-icon">
                                    <Hash size={19} />
                                </div>

                                <div className="teacher-info-text">
                                    <div className="teacher-info-label">
                                        Teacher ID
                                    </div>

                                    <div className="teacher-info-value">
                                        #{teacher.id}
                                    </div>
                                </div>
                            </div>

                        </div>

                    </section>

                    {/* Right column */}
                    <div className="teacher-detail-column">

                        {/* Teaching Information */}
                        <section className="teacher-info-card">

                            <h3>Teaching Information</h3>

                            <div className="teacher-assignment-block">

                                <div className="teacher-info-label teacher-assignment-label">
                                    <Users size={15} />
                                    Assigned Classes
                                </div>

                                <div className="teacher-chip-group">
                                    {assignedClasses.length > 0 ? (
                                        assignedClasses.map((className) => (
                                            <span
                                                className="teacher-chip"
                                                key={className}
                                            >
                                                {className}
                                            </span>
                                        ))
                                    ) : (
                                        <span>No classes assigned</span>
                                    )}
                                </div>

                            </div>

                            <div className="teacher-assignment-block">

                                <div className="teacher-info-label teacher-assignment-label">
                                    <BookOpen size={15} />
                                    Assigned Subjects
                                </div>

                                <div className="teacher-chip-group">
                                    {assignedSubjects.length > 0 ? (
                                        assignedSubjects.map((subject) => (
                                            <span
                                                className="teacher-chip"
                                                key={subject}
                                            >
                                                {subject}
                                            </span>
                                        ))
                                    ) : (
                                        <span>No subjects assigned</span>
                                    )}
                                </div>

                            </div>

                        </section>

                        {/* Account Information */}
                        <section className="teacher-info-card">

                            <h3>Account Information</h3>

                            <div className="teacher-info-list">

                                <div className="teacher-info-row">
                                    <div className="teacher-info-icon">
                                        <UserCheck size={19} />
                                    </div>

                                    <div className="teacher-info-text">
                                        <div className="teacher-info-label">
                                            Account Status
                                        </div>

                                        <div className="teacher-info-value">
                                            <span
                                                className={`teacher-status ${status.toLowerCase()}`}
                                            >
                                                {status}
                                            </span>
                                        </div>
                                    </div>
                                </div>

                                <div className="teacher-info-row">
                                    <div className="teacher-info-icon">
                                        <ShieldCheck size={19} />
                                    </div>

                                    <div className="teacher-info-text">
                                        <div className="teacher-info-label">
                                            Access
                                        </div>

                                        <div className="teacher-info-value">
                                            Teacher account
                                        </div>
                                    </div>
                                </div>

                            </div>

                        </section>

                    </div>

                </div>

            </div>
        </AdminLayout>
    );
}

export default ViewTeacher;
