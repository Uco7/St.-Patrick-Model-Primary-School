
import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../components/AdminLayout";
import "../../styles/studentRegistration.css";

import { registerStudent } from "../../services/admin/studentService";
import { fetchAllClasses } from "../../features/studentManagement/studentManagementSlice";

function StudentRegistration() {
    const dispatch = useDispatch();

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        classes,
        classesLoading,
        classesError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // LOCAL STATE
    // ======================================

    const [formData, setFormData] = useState({
        full_name: "",
        gender: "",
        date_of_birth: "",
        class_id: ""
    });

    const [nameError, setNameError] = useState("");
    const [showRegisterButton, setShowRegisterButton] = useState(false);
    const [loading, setLoading] = useState(false);

    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [registeredStudent, setRegisteredStudent] = useState(null);

    // ======================================
    // FETCH SCHOOL CLASSES
    // ======================================

    useEffect(() => {
        if (!classes.length) {
            dispatch(fetchAllClasses());
        }
    }, [dispatch, classes.length]);

    // ======================================
    // HANDLE INPUT CHANGES
    // ======================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setSuccessMessage("");
        setRegisteredStudent(null);
        setErrorMessage("");

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));

        // Full name validation
        if (name === "full_name") {
            const namePattern = /^[\p{L}\s'-]+$/u;

            if (value.trim().length < 3) {
                setNameError(
                    "Student's name must contain at least 3 characters"
                );
            } else if (!namePattern.test(value.trim())) {
                setNameError("Please enter a valid name");
            } else {
                setNameError("");
            }
        }
    };

    // ======================================
    // HANDLE FORM SUBMISSION
    // ======================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedName = formData.full_name.trim();
        const namePattern = /^[\p{L}\s'-]+$/u;

        if (
            trimmedName.length < 3 ||
            !namePattern.test(trimmedName)
        ) {
            setNameError("Please enter a valid student's name");
            return;
        }

        if (!formData.class_id) {
            setErrorMessage("Please select the student's class.");
            return;
        }

        setNameError("");
        setSuccessMessage("");
        setErrorMessage("");
        setRegisteredStudent(null);

        try {
            setLoading(true);

            const studentData = {
                full_name: trimmedName,
                gender: formData.gender,
                date_of_birth: formData.date_of_birth,
                class_id: Number(formData.class_id)
            };

            const response = await registerStudent(studentData);

            const student =
                response?.data?.student ||
                response?.data ||
                response?.student ||
                response;

            setSuccessMessage(
                response?.message || "Student registered successfully."
            );

            setRegisteredStudent(student);

            setFormData({
                full_name: "",
                gender: "",
                date_of_birth: "",
                class_id: ""
            });

            setShowRegisterButton(false);

        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                error.message ||
                "Unable to register student. Please try again."
            );

        } finally {
            setLoading(false);
        }
    };

    // ======================================
    // SELECTED CLASS NAME
    // ======================================

    const selectedClass = classes.find(
        (schoolClass) =>
            Number(schoolClass.id) === Number(registeredStudent?.class_id)
    );

    // ======================================
    // RENDER
    // ======================================

    return (
        <AdminLayout>
            <div className="student-registration-page">

                {/* PAGE HEADING */}

                <div className="student-registration-header">
                    <h2>Register New Student</h2>
                    <p>Enter the student's details below.</p>
                </div>

                {/* REGISTRATION CARD */}

                <div className="student-registration-card">

                    {/* SUCCESS MESSAGE */}

                    {successMessage && (
                        <div className="student-success-message">
                            <h3>Student Registered Successfully</h3>

                            <p>
                                {successMessage}
                            </p>

                            {registeredStudent && (
                                <>
                                    <p>
                                        Name: {registeredStudent.full_name}
                                    </p>

                                    <p>
                                        Admission Number: {registeredStudent.admission_number}
                                    </p>

                                    <p>
                                        Class: {
                                            registeredStudent.class_name ||
                                            selectedClass?.class_name ||
                                            "Not assigned"
                                        }
                                    </p>
                                </>
                            )}
                        </div>
                    )}

                    {/* ERROR MESSAGE */}

                    {errorMessage && (
                        <div className="student-error-message">
                            {errorMessage}
                        </div>
                    )}

                    {/* CLASS LOADING ERROR */}

                    {classesError && (
                        <div className="student-error-message">
                            <p>{classesError}</p>

                            <button
                                type="button"
                                onClick={() => dispatch(fetchAllClasses())}
                            >
                                Retry Loading Classes
                            </button>
                        </div>
                    )}

                    {/* REGISTRATION FORM */}

                    <form
                        className="student-registration-form"
                        onSubmit={handleSubmit}
                        onFocus={() => setShowRegisterButton(true)}
                    >

                        {/* FULL NAME */}

                        <div className="student-form-group">
                            <label htmlFor="full_name">
                                Student's Full Name
                            </label>

                            <input
                                type="text"
                                id="full_name"
                                name="full_name"
                                placeholder="Enter student's full name"
                                value={formData.full_name}
                                onChange={handleChange}
                                required
                                minLength={3}
                            />

                            {nameError && (
                                <p className="student-form-error">
                                    {nameError}
                                </p>
                            )}
                        </div>

                        {/* GENDER */}

                        <div className="student-form-group">
                            <label htmlFor="gender">
                                Gender
                            </label>

                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                required
                            >
                                <option value="">
                                    Select gender
                                </option>

                                <option value="Male">
                                    Male
                                </option>

                                <option value="Female">
                                    Female
                                </option>
                            </select>
                        </div>

                        {/* DATE OF BIRTH */}

                        <div className="student-form-group">
                            <label htmlFor="date_of_birth">
                                Date of Birth
                            </label>

                            <input
                                type="date"
                                id="date_of_birth"
                                name="date_of_birth"
                                value={formData.date_of_birth}
                                onChange={handleChange}
                                max={new Date().toISOString().split("T")[0]}
                                required
                            />
                        </div>

                        {/* DATABASE-DRIVEN CLASS DROPDOWN */}

                        <div className="student-form-group">
                            <label htmlFor="class_id">
                                Class
                            </label>

                            <select
                                id="class_id"
                                name="class_id"
                                value={formData.class_id}
                                onChange={handleChange}
                                disabled={classesLoading || classes.length === 0}
                                required
                            >
                                <option value="">
                                    {classesLoading
                                        ? "Loading classes..."
                                        : "Select student's class"}
                                </option>

                                {classes.map((schoolClass) => (
                                    <option
                                        key={schoolClass.id}
                                        value={schoolClass.id}
                                    >
                                        {schoolClass.class_name}
                                    </option>
                                ))}
                            </select>

                            {!classesLoading && classes.length === 0 && (
                                <p className="student-form-error">
                                    No classes available. Please reload the classes.
                                </p>
                            )}
                        </div>

                        {/* REGISTER BUTTON */}

                        {showRegisterButton && (
                            <button
                                type="submit"
                                disabled={loading || classesLoading || classes.length === 0}
                            >
                                {loading
                                    ? "Registering..."
                                    : "Register Student"}
                            </button>
                        )}

                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}

export default StudentRegistration;
