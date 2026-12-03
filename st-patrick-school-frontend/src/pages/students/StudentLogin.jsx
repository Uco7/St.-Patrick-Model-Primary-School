import { useState } from "react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";

import {
    School,
    UserRound,
    GraduationCap
} from "lucide-react";

import { studentLoginThunk } from "../../features/students/studentPortalSlice";

import "../../styles/studentRegistration.css";

function StudentLogin() {
    const dispatch = useDispatch();
    const navigate = useNavigate();

    const [admissionNumber, setAdmissionNumber] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [submitting, setSubmitting] = useState(false);

    const handleSubmit = async (event) => {
        event.preventDefault();

        const value = admissionNumber.trim();

        if (!value) {
            setErrorMessage("Please enter your admission number.");
            return;
        }

        setSubmitting(true);
        setErrorMessage("");

        try {
            await dispatch(studentLoginThunk(value)).unwrap();
            navigate("/student/dashboard", { replace: true });
        } catch (error) {
            setErrorMessage(error?.message || "Login failed. Please try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleChange = (event) => {
        setAdmissionNumber(event.target.value);
        setErrorMessage("");
    };

    return (
        <div className="student-login-page">

            <div className="student-login-card">

                {/* School Brand */}
                <div className="student-login-brand">

                    <div className="student-login-logo">
                        <School size={34} />
                    </div>

                    <h2>St. Patrick</h2>
                    <p>Model Primary School</p>

                </div>

                {/* Login Heading */}
                <div className="student-login-heading">

                    <div className="student-login-heading-icon">
                        <GraduationCap size={25} />
                    </div>

                    <h3>Student Login</h3>

                    <p>
                        Enter your admission number to access your student portal.
                    </p>

                </div>

                {/* Login Form */}
                <form
                    className="student-login-form"
                    onSubmit={handleSubmit}
                    noValidate
                >

                    <div className="student-login-field">

                        <label htmlFor="admission_number">
                            Admission Number
                        </label>

                        <div className="student-login-input-wrapper">

                            <UserRound size={19} />

                            <input
                                type="text"
                                id="admission_number"
                                name="admission_number"
                                placeholder="e.g. SPM-2026-01"
                                value={admissionNumber}
                                onChange={handleChange}
                                autoComplete="username"
                                autoCapitalize="characters"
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
                        {submitting ? "Logging in..." : "Login to Student Portal"}
                    </button>

                </form>

                {/* Footer */}
                <div className="student-login-footer">
                    <p>
                        Having trouble logging in?
                        Please contact your class teacher.
                    </p>
                </div>

            </div>

        </div>
    );
}

export default StudentLogin;