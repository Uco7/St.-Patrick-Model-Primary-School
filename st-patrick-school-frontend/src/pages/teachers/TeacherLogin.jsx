import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import { School, Mail, Lock, GraduationCap } from "lucide-react";

import { teacherLoginThunk } from "../../features/teachers/teacherPortalSlice";

// Reuses the student login styles for a matching look.
import "../../styles/studentRegistration.css";

function TeacherLogin() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!email.trim() || !password) {
            setErrorMessage("Please enter your email and password.");
            return;
        }

        setSubmitting(true);
        setErrorMessage("");

        try {
            await dispatch(
                teacherLoginThunk({ email: email.trim(), password })
            ).unwrap();

            navigate("/teacher/dashboard", { replace: true });
        } catch (error) {
            setErrorMessage(error?.message || "Login failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="student-login-page">

            <div className="student-login-card">

                <div className="student-login-brand">
                    <div className="student-login-logo">
                        <School size={34} />
                    </div>

                    <h2>St. Patrick</h2>
                    <p>Model Primary School</p>
                </div>

                <div className="student-login-heading">
                    <div className="student-login-heading-icon">
                        <GraduationCap size={25} />
                    </div>

                    <h3>Teacher Login</h3>
                    <p>Sign in to manage your classes and results.</p>
                </div>

                <form
                    className="student-login-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <div className="student-login-field">
                        <label htmlFor="teacher_email">Email</label>

                        <div className="student-login-input-wrapper">
                            <Mail size={19} />

                            <input
                                type="email"
                                id="teacher_email"
                                placeholder="teacher@school.com"
                                value={email}
                                onChange={(event) => {
                                    setEmail(event.target.value);
                                    setErrorMessage("");
                                }}
                                autoComplete="username"
                                disabled={submitting}
                            />
                        </div>
                    </div>

                    <div className="student-login-field">
                        <label htmlFor="teacher_password">Password</label>

                        <div className="student-login-input-wrapper">
                            <Lock size={19} />

                            <input
                                type="password"
                                id="teacher_password"
                                placeholder="Your password"
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);
                                    setErrorMessage("");
                                }}
                                autoComplete="current-password"
                                disabled={submitting}
                            />
                        </div>

                        {errorMessage && (
                            <small className="student-login-error" role="alert">
                                {errorMessage}
                            </small>
                        )}
                    </div>

                    <button
                        type="submit"
                        className="student-login-submit"
                        disabled={submitting}
                    >
                        {submitting ? "Logging in..." : "Login to Teacher Portal"}
                    </button>

                </form>

                <div className="student-login-footer">
                    <p>
                        Having trouble logging in?
                        Please contact the school administrator.
                    </p>
                </div>

            </div>

        </div>
    );
}

export default TeacherLogin;