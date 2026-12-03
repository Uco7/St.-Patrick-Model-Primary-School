
import { useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import AdminLayout from "../../components/AdminLayout";
import "../../styles/adminRegistration.css";

function AdminRegistration() {
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        password: "",
        role: "admin"
    });

    const [showRegisterButton, setShowRegisterButton] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [nameError, setNameError] = useState("");
    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");

    // Handle input changes and validation
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));

        // Full name validation
        if (name === "full_name") {
            const namePattern = /^[A-Za-z\s'-]+$/;

            if (value.trim().length < 3) {
                setNameError(
                    "Full name must contain at least 3 characters"
                );
            } else if (!namePattern.test(value.trim())) {
                setNameError(
                    "Full name must contain letters only"
                );
            } else {
                setNameError("");
            }
        }

        // Email validation
        if (name === "email") {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailPattern.test(value.trim())) {
                setEmailError(
                    "Please enter a valid email address"
                );
            } else {
                setEmailError("");
            }
        }

        // Password validation
        if (name === "password") {
            if (value.length < 8) {
                setPasswordError(
                    "Password must contain at least 8 characters"
                );
            } else {
                setPasswordError("");
            }
        }
    };

    // Handle form submission
    const handleSubmit = (event) => {
        event.preventDefault();

        const trimmedName = formData.full_name.trim();
        const trimmedEmail = formData.email.trim();

        const namePattern = /^[A-Za-z\s'-]+$/;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        let isValid = true;

        // Validate full name
        if (
            trimmedName.length < 3 ||
            !namePattern.test(trimmedName)
        ) {
            setNameError(
                "Enter a valid full name containing at least 3 letters"
            );
            isValid = false;
        } else {
            setNameError("");
        }

        // Validate email
        if (!emailPattern.test(trimmedEmail)) {
            setEmailError("Please enter a valid email address");
            isValid = false;
        } else {
            setEmailError("");
        }

        // Validate password
        if (formData.password.length < 8) {
            setPasswordError(
                "Password must contain at least 8 characters"
            );
            isValid = false;
        } else {
            setPasswordError("");
        }

        if (!isValid) {
            return;
        }

        console.log("Admin registration data:", {
            ...formData,
            full_name: trimmedName,
            email: trimmedEmail
        });
    };

    return (
        <AdminLayout>
            <div className="admin-registration-page">

                {/* Page heading */}
                <div className="admin-registration-header">
                    <h2>Register New Admin</h2>
                    <p>Create an administrator account for the school.</p>
                </div>

                {/* Registration card */}
                <div className="admin-registration-card">

                    <form
                        className="admin-registration-form"
                        onSubmit={handleSubmit}
                        onFocus={() => setShowRegisterButton(true)}
                    >

                        {/* Full Name */}
                        <div className="admin-form-group">
                            <label htmlFor="full_name">
                                Full Name
                            </label>

                            <input
                                type="text"
                                id="full_name"
                                name="full_name"
                                placeholder="Enter full name"
                                value={formData.full_name}
                                onChange={handleChange}
                                required
                                minLength={3}
                            />

                            {nameError && (
                                <p className="form-error">
                                    {nameError}
                                </p>
                            )}
                        </div>

                        {/* Email Address */}
                        <div className="admin-form-group">
                            <label htmlFor="email">
                                Email Address
                            </label>

                            <input
                                type="email"
                                id="email"
                                name="email"
                                placeholder="Enter email address"
                                value={formData.email}
                                onChange={handleChange}
                                required
                            />

                            {emailError && (
                                <p className="form-error">
                                    {emailError}
                                </p>
                            )}
                        </div>

                        {/* Password */}
                        <div className="admin-form-group">
                            <label htmlFor="password">
                                Password
                            </label>

                            <div className="password-input-wrapper">
                                <input
                                    type={
                                        showPassword
                                            ? "text"
                                            : "password"
                                    }
                                    id="password"
                                    name="password"
                                    placeholder="Enter password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    required
                                    minLength={8}
                                />

                                <button
                                    type="button"
                                    className="password-toggle-button"
                                    onClick={() =>
                                        setShowPassword(!showPassword)
                                    }
                                    aria-label={
                                        showPassword
                                            ? "Hide password"
                                            : "Show password"
                                    }
                                >
                                    {showPassword ? (
                                        <EyeOff size={19} />
                                    ) : (
                                        <Eye size={19} />
                                    )}
                                </button>
                            </div>

                            {passwordError && (
                                <p className="form-error">
                                    {passwordError}
                                </p>
                            )}
                        </div>

                        {/* Account Role */}
                        <div className="admin-form-group">
                            <label htmlFor="role">
                                Account Role
                            </label>

                            <select
                                id="role"
                                name="role"
                                value={formData.role}
                                onChange={handleChange}
                                required
                            >
                                <option value="admin">
                                    Admin
                                </option>

                                <option value="super_admin">
                                    Super Admin
                                </option>
                            </select>
                        </div>

                        {/* Register button */}
                        {showRegisterButton && (
                            <button type="submit">
                                Register Admin
                            </button>
                        )}

                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}

export default AdminRegistration;
