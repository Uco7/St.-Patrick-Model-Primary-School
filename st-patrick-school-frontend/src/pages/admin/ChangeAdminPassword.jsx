
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    ArrowLeft,
    KeyRound,
    UserRound,
    Mail,
    Eye,
    EyeOff,
    Save,
    ShieldCheck
} from "lucide-react";

import AdminLayout from "../../components/AdminLayout";

import {
    fetchAdminDetails,
    clearSelectedAdmin,
    resetAdminPasswordById
} from "../../features/adminManagement/adminManagementSlice";

import "../../styles/changeAdminPassword.css";

function ChangeAdminPassword() {

    const { id } = useParams();

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const {
        selectedAdmin,
        detailsLoading,
        detailsError,
        passwordLoading,
        passwordError
    } = useSelector((state) => state.adminManagement);

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [validationError, setValidationError] = useState("");

    // Fetch administrator details
    useEffect(() => {

        dispatch(fetchAdminDetails(id));

        return () => {
            dispatch(clearSelectedAdmin());
        };

    }, [dispatch, id]);

    // Handle password reset
    const handleSubmit = async (e) => {

        e.preventDefault();

        setValidationError("");

        if (!newPassword || !confirmPassword) {
            setValidationError("Please complete both password fields.");
            return;
        }

        if (newPassword.length < 8) {
            setValidationError("Password must contain at least 8 characters.");
            return;
        }

        if (newPassword !== confirmPassword) {
            setValidationError("The passwords do not match.");
            return;
        }

        try {

            await dispatch(
                resetAdminPasswordById({
                    id,
                    newPassword
                })
            ).unwrap();

            window.alert("Administrator password reset successfully.");

            navigate("/admin/management");

        } catch (error) {

            setValidationError(
                typeof error === "string"
                    ? error
                    : "Failed to reset administrator password."
            );

        }
    };

    return (
        <AdminLayout>

            <div className="change-admin-password-page">

                {/* PAGE HEADER */}
                <div className="password-page-header">

                    <div>
                        <h2>Change Admin Password</h2>

                        <p>
                            Set a new password for an administrator account.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="password-back-btn"
                        onClick={() => navigate("/admin/management")}
                    >
                        <ArrowLeft size={18} />
                        Back to Admins
                    </button>

                </div>

                {/* LOADING */}
                {detailsLoading && (
                    <div className="password-loading">
                        Loading administrator details...
                    </div>
                )}

                {/* DETAILS ERROR */}
                {!detailsLoading && detailsError && (
                    <div className="password-error">
                        <p>{detailsError}</p>

                        <button
                            type="button"
                            onClick={() => dispatch(fetchAdminDetails(id))}
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* PASSWORD FORM */}
                {!detailsLoading && !detailsError && selectedAdmin && (

                    <div className="change-password-card">

                        {/* CARD HEADER */}
                        <div className="password-card-header">

                            <div className="password-card-icon">
                                <KeyRound size={25} />
                            </div>

                            <div>
                                <h3>Update Password</h3>

                                <p>
                                    Enter and confirm the new password below.
                                </p>
                            </div>

                        </div>

                        {/* ADMIN INFORMATION */}
                        <div className="password-admin-info">

                            <div className="password-admin-avatar">
                                <UserRound size={24} />
                            </div>

                            <div className="password-admin-details">

                                <h4>{selectedAdmin.full_name}</h4>

                                <p>
                                    <Mail size={14} />
                                    {selectedAdmin.email}
                                </p>

                                <span>
                                    {selectedAdmin.role === "super_admin"
                                        ? "Super Admin"
                                        : "Admin"}
                                </span>

                            </div>

                        </div>

                        {/* SECURITY INFORMATION */}
                        <div className="password-security-note">

                            <ShieldCheck size={19} />

                            <p>
                                Choose a strong password with at least
                                8 characters.
                            </p>

                        </div>

                        {/* FORM */}
                        <form
                            className="change-password-form"
                            onSubmit={handleSubmit}
                        >

                            {/* NEW PASSWORD */}
                            <div className="password-form-group">

                                <label htmlFor="newPassword">
                                    New Password
                                </label>

                                <div className="password-input-wrapper">

                                    <KeyRound size={18} />

                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        id="newPassword"
                                        placeholder="Enter new password"
                                        value={newPassword}
                                        onChange={(e) =>
                                            setNewPassword(e.target.value)
                                        }
                                        autoComplete="new-password"
                                    />

                                    <button
                                        type="button"
                                        className="password-visibility-btn"
                                        onClick={() =>
                                            setShowNewPassword(!showNewPassword)
                                        }
                                        aria-label={
                                            showNewPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showNewPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />
                                        }
                                    </button>

                                </div>

                            </div>

                            {/* CONFIRM PASSWORD */}
                            <div className="password-form-group">

                                <label htmlFor="confirmPassword">
                                    Confirm New Password
                                </label>

                                <div className="password-input-wrapper">

                                    <KeyRound size={18} />

                                    <input
                                        type={
                                            showConfirmPassword
                                                ? "text"
                                                : "password"
                                        }
                                        id="confirmPassword"
                                        placeholder="Confirm new password"
                                        value={confirmPassword}
                                        onChange={(e) =>
                                            setConfirmPassword(e.target.value)
                                        }
                                        autoComplete="new-password"
                                    />

                                    <button
                                        type="button"
                                        className="password-visibility-btn"
                                        onClick={() =>
                                            setShowConfirmPassword(
                                                !showConfirmPassword
                                            )
                                        }
                                        aria-label={
                                            showConfirmPassword
                                                ? "Hide password"
                                                : "Show password"
                                        }
                                    >
                                        {showConfirmPassword
                                            ? <EyeOff size={18} />
                                            : <Eye size={18} />
                                        }
                                    </button>

                                </div>

                            </div>

                            {/* VALIDATION ERROR */}
                            {(validationError || passwordError) && (
                                <p className="password-validation-error">
                                    {validationError || passwordError}
                                </p>
                            )}

                            {/* FORM ACTIONS */}
                            <div className="password-form-actions">

                                <button
                                    type="button"
                                    className="password-cancel-btn"
                                    disabled={passwordLoading}
                                    onClick={() =>
                                        navigate("/admin/management")
                                    }
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="password-submit-btn"
                                    disabled={passwordLoading}
                                >
                                    <Save size={17} />

                                    {passwordLoading
                                        ? "Updating Password..."
                                        : "Update Password"}
                                </button>

                            </div>

                        </form>

                    </div>

                )}

                {/* ADMIN NOT FOUND */}
                {!detailsLoading && !detailsError && !selectedAdmin && (
                    <div className="password-error">
                        Administrator details could not be found.
                    </div>
                )}

            </div>

        </AdminLayout>
    );
}

export default ChangeAdminPassword;
