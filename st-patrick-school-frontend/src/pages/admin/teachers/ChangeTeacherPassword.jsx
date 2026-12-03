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

import AdminLayout from "../../../components/AdminLayout";

import {
    fetchTeacherById,
    clearSelectedTeacher,
    clearTeacherPasswordError,
    updateTeacherPasswordById
} from "../../../features/teacherManagement/teacherManagementSlice";

// Reuses the admin password page styles.
import "../../../styles/changeAdminPassword.css";

function ChangeTeacherPassword() {

    const { id } = useParams();

    const navigate = useNavigate();
    const dispatch = useDispatch();

    const {
        selectedTeacher,
        detailsLoading,
        detailsError,
        passwordLoading,
        passwordError
    } = useSelector((state) => state.teacherManagement);

    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");

    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);

    const [validationError, setValidationError] = useState("");

    // Fetch teacher details
    useEffect(() => {

        dispatch(fetchTeacherById(id));

        return () => {
            dispatch(clearSelectedTeacher());
            dispatch(clearTeacherPasswordError());
        };

    }, [dispatch, id]);

    const handleSubmit = async (e) => {

        e.preventDefault();

        setValidationError("");
        dispatch(clearTeacherPasswordError());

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
                updateTeacherPasswordById({
                    teacherId: id,
                    password: newPassword
                })
            ).unwrap();

            window.alert("Teacher password changed successfully.");

            navigate("/admin/teachers");

        } catch (error) {

            setValidationError(
                typeof error === "string"
                    ? error
                    : "Failed to change the teacher's password."
            );

        }
    };

    return (
        <AdminLayout>

            <div className="change-admin-password-page">

                {/* PAGE HEADER */}
                <div className="password-page-header">

                    <div>
                        <h2>Change Teacher Password</h2>

                        <p>
                            Set a new password for a teacher account.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="password-back-btn"
                        onClick={() => navigate("/admin/teachers")}
                    >
                        <ArrowLeft size={18} />
                        Back to Teachers
                    </button>

                </div>

                {/* LOADING */}
                {detailsLoading && (
                    <div className="password-loading">
                        Loading teacher details...
                    </div>
                )}

                {/* DETAILS ERROR */}
                {!detailsLoading && detailsError && (
                    <div className="password-error">
                        <p>{detailsError}</p>

                        <button
                            type="button"
                            onClick={() => dispatch(fetchTeacherById(id))}
                        >
                            Try Again
                        </button>
                    </div>
                )}

                {/* PASSWORD FORM */}
                {!detailsLoading && !detailsError && selectedTeacher && (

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

                        {/* TEACHER INFORMATION */}
                        <div className="password-admin-info">

                            <div className="password-admin-avatar">
                                <UserRound size={24} />
                            </div>

                            <div className="password-admin-details">

                                <h4>{selectedTeacher.full_name}</h4>

                                <p>
                                    <Mail size={14} />
                                    {selectedTeacher.email}
                                </p>

                                <span>
                                    Teacher
                                    {selectedTeacher.status
                                        ? ` · ${selectedTeacher.status}`
                                        : ""}
                                </span>

                            </div>

                        </div>

                        {/* SECURITY INFORMATION */}
                        <div className="password-security-note">

                            <ShieldCheck size={19} />

                            <p>
                                Choose a strong password with at least
                                8 characters, and share it with the teacher
                                privately.
                            </p>

                        </div>

                        {/* FORM */}
                        <form
                            className="change-password-form"
                            onSubmit={handleSubmit}
                        >

                            {/* NEW PASSWORD */}
                            <div className="password-form-group">

                                <label htmlFor="teacherNewPassword">
                                    New Password
                                </label>

                                <div className="password-input-wrapper">

                                    <KeyRound size={18} />

                                    <input
                                        type={showNewPassword ? "text" : "password"}
                                        id="teacherNewPassword"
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

                                <label htmlFor="teacherConfirmPassword">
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
                                        id="teacherConfirmPassword"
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
                                    onClick={() => navigate("/admin/teachers")}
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

                {/* TEACHER NOT FOUND */}
                {!detailsLoading && !detailsError && !selectedTeacher && (
                    <div className="password-error">
                        Teacher details could not be found.
                    </div>
                )}

            </div>

        </AdminLayout>
    );
}

export default ChangeTeacherPassword;