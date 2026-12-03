
import { useState } from "react";
import { GraduationCap, Eye, EyeOff } from "lucide-react";
import { loginAdmin } from "../../services/admin/adminService";
import "../../styles/adminLogin.css";
import { useDispatch } from "react-redux";
import { loginSuccess } from "../../features/auth/authSlice";
import {  useNavigate } from "react-router-dom";
import validateForm from "../../utils/loginValidation"

function AdminLogin() {
    const dispatch = useDispatch();
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fieldErrors, setFieldErrors] = useState({
        email:"",
        password:"",
        general: ""

    });
    const navigate=useNavigate()

   const handleLogin = async (event) => {
    event.preventDefault();

    // Validate the form before making an API request
   const isValid = validateForm(email, password, setFieldErrors);
    if (!isValid) {
        return;
    }

    setLoading(true);

    setFieldErrors({
        email: "",
        password: "",
        general: ""
    });

    try {
       const response = await loginAdmin(email, password);

        const admin = response.data.admin;

        dispatch(loginSuccess({
            user: admin
        }));


        navigate("/admin/dashboard", { replace: true });

    } catch (error) {
        const errorMessage = error.response?.data?.message || "";

        if (errorMessage.toLowerCase().includes("email")) {
            setFieldErrors({
                email: errorMessage,
                password: "",
                general: ""
            });

        } else if (errorMessage.toLowerCase().includes("password")) {
            setFieldErrors({
                email: "",
                password: errorMessage,
                general: ""
            });

        } else {
            setFieldErrors({
                email: "",
                password: "",
                general: errorMessage || "Login failed. Please try again."
            });
        }

    } finally {
        setLoading(false);
    }
};
    return (
        <div className="login-page">
            <div className="login-card">

                <div className="login-brand">
                    <GraduationCap size={48} />
                    <h1>St. Patrick</h1>
                    <p>Model Primary School</p>
                </div>

                <div className="login-heading">
                    <h2>Admin Login</h2>
                    <p>Sign in to access your school dashboard.</p>
                </div>

                <form onSubmit={handleLogin}>
                        {fieldErrors.general && (
                            <p className="login-error">
                                {fieldErrors.general}
                            </p>
                        )}
                    <div className="login-form-group">
                        <label>Email Address</label>
                        <input
                        type="email"
                        placeholder="Enter your email"
                        className={fieldErrors.email ? "input-error" : ""}
                        value={email}
                        onChange={(event) => {
                            setEmail(event.target.value);

                            setFieldErrors((previousErrors) => ({
                                ...previousErrors,
                                email: ""
                            }));
                        }}
                        required
                    />

                    {fieldErrors.email && (
                        <p className="field-error">
                            {fieldErrors.email}
                        </p>
                    )}
                  </div>

                    <div className="login-form-group">
                        <label>Password</label>

                        <div className="password-input-wrapper">
                            <input
                                type={showPassword ? "text" : "password"}
                                placeholder="Enter your password"
                                className={fieldErrors.password ? "input-error" : ""}
                                value={password}
                                onChange={(event) => {
                                    setPassword(event.target.value);

                                    setFieldErrors((previousErrors) => ({
                                        ...previousErrors,
                                        password: ""
                                    }));
                                }}
                                required
                            />
                          

                            <button
                                type="button"
                                className="password-toggle"
                                onClick={() => setShowPassword(!showPassword)}
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword
                                    ? <EyeOff size={20} />
                                    : <Eye size={20} />
                                }
                            </button>
                        </div>
                    </div>

                                    {fieldErrors.password && (
                    <p className="field-error">
                        {fieldErrors.password}
                    </p>
                )}

                    <button
                        type="submit"
                        className="login-button"
                        disabled={loading}
                    >
                        {loading ? "Signing in..." : "Sign In"}
                    </button>
                </form>

            </div>
        </div>
    );
}

export default AdminLogin;
