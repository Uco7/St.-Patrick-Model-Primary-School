
import {
    ArrowLeft,
    UserRound,
    Mail,
    Phone,
    ShieldCheck,
    CalendarDays,
    Pencil,
    UserCheck,
    Clock,
    RefreshCw
} from "lucide-react";

import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../components/AdminLayout";
import "../../styles/adminManagement.css";

import {
    fetchAdminDetails,
    clearSelectedAdmin
} from "../../features/adminManagement/adminManagementSlice";


const getInitials = (name = "") => {
    if (!name.trim()) return "AD";

    return name
        .trim()
        .split(/\s+/)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();
};


const formatDate = (date) => {
    if (!date) return "Not available";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) {
        return "Not available";
    }

    return parsedDate.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric"
    });
};


function ViewAdmin() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    const {
        selectedAdmin,
        detailsLoading,
        detailsError
    } = useSelector((state) => state.adminManagement);


    // Fetch the selected administrator from the backend.
    useEffect(() => {
        if (id) {
            dispatch(fetchAdminDetails(id));
        }

        return () => {
            dispatch(clearSelectedAdmin());
        };
    }, [dispatch, id]);


    // Retry loading administrator details.
    const handleRetry = () => {
        if (id) {
            dispatch(fetchAdminDetails(id));
        }
    };


    // Loading state
    if (detailsLoading) {
        return (
            <AdminLayout>
                <div className="admin-management-page">
                    <div className="management-header">
                        <div>
                            <h2>Administrator Details</h2>
                            <p>Loading administrator information...</p>
                        </div>

                        <button
                            type="button"
                            className="admin-back-btn"
                            onClick={() => navigate("/admin/management")}
                        >
                            <ArrowLeft size={18} />
                            Back to Admins
                        </button>
                    </div>

                    <section className="admin-info-card">
                        <p>Please wait while administrator details are loading.</p>
                    </section>
                </div>
            </AdminLayout>
        );
    }


    // Error state
    if (detailsError || !selectedAdmin) {
        return (
            <AdminLayout>
                <div className="admin-management-page">
                    <div className="management-header">
                        <div>
                            <h2>Administrator Details</h2>
                            <p>Unable to load administrator information.</p>
                        </div>

                        <button
                            type="button"
                            className="admin-back-btn"
                            onClick={() => navigate("/admin/management")}
                        >
                            <ArrowLeft size={18} />
                            Back to Admins
                        </button>
                    </div>

                    <section className="admin-info-card">
                        <h3>
                            {detailsError
                                ? "Something went wrong"
                                : "Administrator not found"}
                        </h3>

                        <p>
                            {detailsError ||
                                "The administrator account could not be found."}
                        </p>

                        <button
                            type="button"
                            className="add-admin-btn"
                            onClick={handleRetry}
                        >
                            <RefreshCw size={17} />
                            Try Again
                        </button>
                    </section>
                </div>
            </AdminLayout>
        );
    }


    // Actual administrator data from Redux
    const admin = selectedAdmin;

    const fullName = admin.full_name || "Name not provided";
    const email = admin.email || "Email not provided";

    const roleLabel =
        admin.role === "super_admin" ? "Super Admin" : "Admin";

    const isActive =
        typeof admin.is_active === "boolean"
            ? admin.is_active
            : admin.status?.toLowerCase() === "active";

    const status = isActive ? "Active" : "Inactive";

    const phone =
        admin.phone ||
        admin.phone_number ||
        "Not provided";

    const lastLogin =
        admin.last_login ||
        admin.last_login_at ||
        null;


    return (
        <AdminLayout>
            <div className="admin-management-page">

                {/* Page Header */}
                <div className="management-header">
                    <div>
                        <h2>Administrator Details</h2>
                        <p>View administrator account information.</p>
                    </div>

                    <button
                        type="button"
                        className="admin-back-btn"
                        onClick={() => navigate("/admin/management")}
                    >
                        <ArrowLeft size={18} />
                        Back to Admins
                    </button>
                </div>


                {/* Profile Card */}
                <section className="admin-profile-card">

                    <div className="admin-profile-banner" />

                    <div className="admin-profile-body">

                        <div className="admin-profile-avatar">
                            {getInitials(fullName)}
                        </div>

                        <div className="admin-profile-heading">
                            <h3>{fullName}</h3>
                            <p>{email}</p>

                            <div className="admin-badge-row">
                                <span className="admin-role">
                                    {roleLabel}
                                </span>

                                <span
                                    className={`admin-status ${
                                        status.toLowerCase()
                                    }`}
                                >
                                    {status}
                                </span>
                            </div>
                        </div>

                        <div className="admin-profile-actions">
                            <button
                                type="button"
                                className="add-admin-btn"
                                onClick={() =>
                                    navigate(
                                        `/admin/management/${id}/edit`
                                    )
                                }
                            >
                                <Pencil size={17} />
                                Edit Administrator
                            </button>
                        </div>

                    </div>

                </section>


                {/* Information Cards */}
                <div className="admin-detail-layout">

                    {/* Personal Information */}
                    <section className="admin-info-card">

                        <h3>Personal Information</h3>

                        <div className="admin-info-list">

                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <UserRound size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Full Name
                                    </div>

                                    <div className="admin-info-value">
                                        {fullName}
                                    </div>
                                </div>
                            </div>


                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <Mail size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Email Address
                                    </div>

                                    <div className="admin-info-value">
                                        {email}
                                    </div>
                                </div>
                            </div>


                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <Phone size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Phone Number
                                    </div>

                                    <div className="admin-info-value">
                                        {phone}
                                    </div>
                                </div>
                            </div>

                        </div>

                    </section>


                    {/* Account Details */}
                    <section className="admin-info-card">

                        <h3>Account Details</h3>

                        <div className="admin-info-list">

                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <ShieldCheck size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Account Role
                                    </div>

                                    <div className="admin-info-value">
                                        {roleLabel}
                                    </div>
                                </div>
                            </div>


                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <UserCheck size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Account Status
                                    </div>

                                    <div className="admin-info-value">
                                        <span
                                            className={`admin-status ${
                                                status.toLowerCase()
                                            }`}
                                        >
                                            {status}
                                        </span>
                                    </div>
                                </div>
                            </div>


                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <CalendarDays size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Date Registered
                                    </div>

                                    <div className="admin-info-value">
                                        {formatDate(admin.created_at)}
                                    </div>
                                </div>
                            </div>


                            <div className="admin-info-row">
                                <div className="admin-info-icon">
                                    <Clock size={19} />
                                </div>

                                <div className="admin-info-text">
                                    <div className="admin-info-label">
                                        Last Login
                                    </div>

                                    <div className="admin-info-value">
                                        {formatDate(lastLogin)}
                                    </div>
                                </div>
                            </div>

                        </div>

                    </section>

                </div>

            </div>
        </AdminLayout>
    );
}

export default ViewAdmin;
