import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    ArrowLeft,
    Save,
    UserRound,
    Mail,
    ShieldCheck,
    UserCheck,
    RefreshCw
} from "lucide-react";

import AdminLayout from "../../components/AdminLayout";
import "../../styles/adminManagement.css";

import {
    fetchAdminDetails,
    updateAdminById,
    clearSelectedAdmin
} from "../../features/adminManagement/adminManagementSlice";


const getInitials = (name = "") =>
    name
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?";


const EditAdmin = () => {

    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // Redux state
    const {
        selectedAdmin,
        detailsLoading,
        detailsError,
        actionLoading
    } = useSelector((state) => state.adminManagement);

    // Form state
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        role: "admin",
        is_active: true
    });

    const [saveError, setSaveError] = useState("");


    // ========================================
    // FETCH ADMINISTRATOR DETAILS
    // ========================================

    useEffect(() => {

        if (id) {
            dispatch(fetchAdminDetails(id));
        }

        return () => {
            dispatch(clearSelectedAdmin());
        };

    }, [dispatch, id]);


    // ========================================
    // POPULATE FORM WITH DATABASE DATA
    // (done during render when a new record arrives, not in an effect)
    // ========================================

    const [syncedAdmin, setSyncedAdmin] = useState(null);

    if (selectedAdmin && selectedAdmin !== syncedAdmin) {

        setSyncedAdmin(selectedAdmin);

        setFormData({
            full_name: selectedAdmin.full_name || "",
            email: selectedAdmin.email || "",
            role: selectedAdmin.role || "admin",
            is_active:
                typeof selectedAdmin.is_active === "boolean"
                    ? selectedAdmin.is_active
                    : selectedAdmin.status?.toLowerCase() === "active"
        });

    }


    // ========================================
    // HANDLE INPUT CHANGES
    // ========================================

    const handleChange = (event) => {

        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: name === "is_active"
                ? value === "true"
                : value
        }));

        setSaveError("");
    };


    // ========================================
    // SAVE ADMINISTRATOR CHANGES
    // ========================================

    const handleSubmit = async (event) => {

        event.preventDefault();

        setSaveError("");

        const adminData = {
            full_name: formData.full_name.trim(),
            email: formData.email.trim(),
            role: formData.role,
            is_active: formData.is_active
        };

        if (!adminData.full_name || !adminData.email) {
            setSaveError("Full name and email address are required.");
            return;
        }

        try {

            await dispatch(
                updateAdminById({
                    id,
                    adminData
                })
            ).unwrap();

            window.alert("Administrator details updated successfully.");

            navigate(`/admin/management/${id}`);

        } catch (error) {

            setSaveError(
                typeof error === "string"
                    ? error
                    : error?.message || "Failed to update administrator details."
            );

        }
    };


    // ========================================
    // RETRY FETCHING ADMINISTRATOR
    // ========================================

    const handleRetry = () => {

        if (id) {
            dispatch(fetchAdminDetails(id));
        }

    };


    // ========================================
    // LOADING STATE
    // ========================================

    if (detailsLoading) {

        return (
            <AdminLayout>

                <div className="admin-management-page">

                    <div className="management-header">
                        <div>
                            <h2>Edit Administrator</h2>
                            <p>Loading administrator information...</p>
                        </div>
                    </div>

                    <section className="admin-info-card">
                        <p>Please wait while administrator details are loading.</p>
                    </section>

                </div>

            </AdminLayout>
        );
    }


    // ========================================
    // ERROR / NOT FOUND STATE
    // ========================================

    if (detailsError || !selectedAdmin) {

        return (
            <AdminLayout>

                <div className="admin-management-page">

                    <div className="management-header">
                        <div>
                            <h2>Edit Administrator</h2>
                            <p>Unable to load administrator information.</p>
                        </div>

                        <button
                            type="button"
                            className="admin-back-btn"
                            onClick={() => navigate("/admin/management")}
                        >
                            <ArrowLeft size={17} />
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


    // ========================================
    // ADMINISTRATOR INFORMATION
    // ========================================

    const roleLabel =
        formData.role === "super_admin"
            ? "Super Admin"
            : "Admin";

    const status = formData.is_active ? "Active" : "Inactive";


    return (

        <AdminLayout>

            <div className="admin-management-page">

                {/* PAGE HEADER */}
                <div className="management-header">

                    <div>
                        <h2>Edit Administrator</h2>

                        <p>
                            Update administrator account information.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="admin-back-btn"
                        onClick={() =>
                            navigate(`/admin/management/${id}`)
                        }
                    >
                        <ArrowLeft size={17} />
                        Back to Details
                    </button>

                </div>


                <div className="admin-edit-layout">

                    {/* LIVE ADMINISTRATOR SUMMARY */}
                    <aside className="admin-edit-summary">

                        <div className="admin-profile-avatar">
                            {getInitials(formData.full_name)}
                        </div>

                        <h3>
                            {formData.full_name || "Unnamed Administrator"}
                        </h3>

                        <p>
                            {formData.email || "No email"}
                        </p>

                        <div className="admin-badge-row">

                            <span className="admin-role">
                                {roleLabel}
                            </span>

                            <span
                                className={`admin-status ${status.toLowerCase()}`}
                            >
                                {status}
                            </span>

                        </div>

                        <div className="admin-edit-note">
                            Changes appear here as you type and are applied
                            when you save.
                        </div>

                    </aside>


                    {/* EDIT FORM */}
                    <div className="admin-edit-card">

                        <div className="admin-edit-card-heading">

                            <div className="admin-edit-icon">
                                <UserRound size={24} />
                            </div>

                            <div>
                                <h3>Administrator Information</h3>

                                <p>
                                    Make changes to the account details below.
                                </p>
                            </div>

                        </div>


                        <form onSubmit={handleSubmit}>

                            <div className="admin-edit-form-grid">

                                {/* FULL NAME */}
                                <div className="admin-form-group">

                                    <label htmlFor="full_name">
                                        Full Name
                                    </label>

                                    <div className="admin-input-wrapper">

                                        <UserRound size={18} />

                                        <input
                                            id="full_name"
                                            type="text"
                                            name="full_name"
                                            value={formData.full_name}
                                            onChange={handleChange}
                                            placeholder="Enter full name"
                                            required
                                        />

                                    </div>

                                </div>


                                {/* EMAIL */}
                                <div className="admin-form-group">

                                    <label htmlFor="email">
                                        Email Address
                                    </label>

                                    <div className="admin-input-wrapper">

                                        <Mail size={18} />

                                        <input
                                            id="email"
                                            type="email"
                                            name="email"
                                            value={formData.email}
                                            onChange={handleChange}
                                            placeholder="Enter email address"
                                            required
                                        />

                                    </div>

                                </div>


                                {/* ROLE */}
                                <div className="admin-form-group">

                                    <label htmlFor="role">
                                        Administrator Role
                                    </label>

                                    <div className="admin-input-wrapper">

                                        <ShieldCheck size={18} />

                                        <select
                                            id="role"
                                            name="role"
                                            value={formData.role}
                                            onChange={handleChange}
                                        >
                                            <option value="admin">
                                                Admin
                                            </option>

                                            <option value="super_admin">
                                                Super Admin
                                            </option>
                                        </select>

                                    </div>

                                </div>


                                {/* ACCOUNT STATUS */}
                                <div className="admin-form-group">

                                    <label htmlFor="is_active">
                                        Account Status
                                    </label>

                                    <div className="admin-input-wrapper">

                                        <UserCheck size={18} />

                                        <select
                                            id="is_active"
                                            name="is_active"
                                            value={String(formData.is_active)}
                                            onChange={handleChange}
                                        >
                                            <option value="true">
                                                Active
                                            </option>

                                            <option value="false">
                                                Inactive
                                            </option>
                                        </select>

                                    </div>

                                </div>

                            </div>


                            {/* SAVE ERROR */}
                            {saveError && (
                                <p className="admin-error-message">
                                    {saveError}
                                </p>
                            )}


                            {/* FORM ACTIONS */}
                            <div className="admin-edit-actions">

                                <button
                                    type="button"
                                    className="admin-cancel-btn"
                                    disabled={actionLoading}
                                    onClick={() =>
                                        navigate(`/admin/management/${id}`)
                                    }
                                >
                                    Cancel
                                </button>


                                <button
                                    type="submit"
                                    className="admin-save-btn"
                                    disabled={actionLoading}
                                >

                                    <Save size={17} />

                                    {actionLoading
                                        ? "Saving Changes..."
                                        : "Save Changes"}

                                </button>

                            </div>

                        </form>

                    </div>

                </div>

            </div>

        </AdminLayout>

    );
};

export default EditAdmin;