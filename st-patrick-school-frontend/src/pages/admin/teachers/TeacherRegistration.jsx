import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    Eye,
    EyeOff,
    ArrowLeft,
    UserRound,
    BookOpen
} from "lucide-react";

import AdminLayout from "../../../components/AdminLayout";
import "../../../styles/teacherRegistration.css";

import { registerTeacher } from "../../../services/admin/teacherService";

import {
    fetchClasses,
    fetchSubjects
} from "../../../features/teacherManagement/schoolResourcesSlice";

const BIO_MAX = 1000;

const TEACHER_TYPE_LABELS = {
    regular: "Regular teacher",
    corper: "Corper"
};

function TeacherRegistration() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Redux state
    const {
        classes,
        subjects,
        classesLoading,
        subjectsLoading,
        classesError,
        subjectsError
    } = useSelector((state) => state.schoolResources);

    // Form state
    const [formData, setFormData] = useState({
        full_name: "",
        email: "",
        password: "",
        gender: "",
        teacher_type: "",
        bio: "",
        class_assignments: []
    });

    const [showPassword, setShowPassword] = useState(false);
    const [showRegisterButton, setShowRegisterButton] = useState(false);
    const [loading, setLoading] = useState(false);

    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");
    const [registeredTeacher, setRegisteredTeacher] = useState(null);

    // Local validation errors have distinct names
    const [nameError, setNameError] = useState("");
    const [emailError, setEmailError] = useState("");
    const [passwordError, setPasswordError] = useState("");
    const [classValidationError, setClassValidationError] = useState("");
    const [subjectValidationError, setSubjectValidationError] = useState("");

    // Fetch classes and subjects
    useEffect(() => {
        if (classes.length === 0 && !classesLoading) {
            dispatch(fetchClasses());
        }

        if (subjects.length === 0 && !subjectsLoading) {
            dispatch(fetchSubjects());
        }
    }, [
        dispatch,
        classes.length,
        subjects.length,
        classesLoading,
        subjectsLoading
    ]);

    // Normal input changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setSuccessMessage("");
        setRegisteredTeacher(null);
        setErrorMessage("");

        // Switching away from Corper clears the bio.
        setFormData((previousData) => ({
            ...previousData,
            [name]: value,
            ...(name === "teacher_type" && value !== "corper"
                ? { bio: "" }
                : {})
        }));

        if (name === "full_name") {
            const namePattern = /^[\p{L}\s'-]+$/u;

            if (value.trim().length < 3) {
                setNameError("Full name must contain at least 3 characters");
            } else if (!namePattern.test(value.trim())) {
                setNameError("Please enter a valid name");
            } else {
                setNameError("");
            }
        }

        if (name === "email") {
            const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            setEmailError(
                emailPattern.test(value.trim())
                    ? ""
                    : "Please enter a valid email address"
            );
        }

        if (name === "password") {
            setPasswordError(
                value.length >= 8
                    ? ""
                    : "Password must contain at least 8 characters"
            );
        }
    };

    // Select or deselect a class
    const handleClassChange = (classId) => {
        setFormData((previousData) => {
            const alreadySelected =
                previousData.class_assignments.some(
                    (item) => Number(item.class_id) === Number(classId)
                );

            return {
                ...previousData,
                class_assignments: alreadySelected
                    ? previousData.class_assignments.filter(
                        (item) => Number(item.class_id) !== Number(classId)
                    )
                    : [
                        ...previousData.class_assignments,
                        {
                            class_id: Number(classId),
                            subject_ids: []
                        }
                    ]
            };
        });

        setClassValidationError("");
        setSubjectValidationError("");
        setSuccessMessage("");
        setErrorMessage("");
        setRegisteredTeacher(null);
    };

    // Select or deselect a subject for a class
    const handleSubjectChange = (classId, subjectId) => {
        setFormData((previousData) => ({
            ...previousData,
            class_assignments: previousData.class_assignments.map(
                (assignment) => {
                    if (Number(assignment.class_id) !== Number(classId)) {
                        return assignment;
                    }

                    const alreadySelected =
                        assignment.subject_ids.includes(Number(subjectId));

                    return {
                        ...assignment,
                        subject_ids: alreadySelected
                            ? assignment.subject_ids.filter(
                                (id) => Number(id) !== Number(subjectId)
                            )
                            : [
                                ...assignment.subject_ids,
                                Number(subjectId)
                            ]
                    };
                }
            )
        }));

        setSubjectValidationError("");
        setSuccessMessage("");
        setErrorMessage("");
        setRegisteredTeacher(null);
    };

    // Check whether class is selected
    const isClassSelected = (classId) => {
        return formData.class_assignments.some(
            (item) => Number(item.class_id) === Number(classId)
        );
    };

    // Get assignment for a class
    const getClassAssignment = (classId) => {
        return formData.class_assignments.find(
            (item) => Number(item.class_id) === Number(classId)
        );
    };

    // Submit registration
    const handleSubmit = async (event) => {
        event.preventDefault();

        const trimmedName = formData.full_name.trim();
        const trimmedEmail = formData.email.trim();

        const namePattern = /^[\p{L}\s'-]+$/u;
        const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

        let isValid = true;

        if (
            trimmedName.length < 3 ||
            !namePattern.test(trimmedName)
        ) {
            setNameError("Please enter a valid teacher's name");
            isValid = false;
        } else {
            setNameError("");
        }

        if (!emailPattern.test(trimmedEmail)) {
            setEmailError("Please enter a valid email address");
            isValid = false;
        } else {
            setEmailError("");
        }

        if (formData.password.length < 8) {
            setPasswordError("Password must contain at least 8 characters");
            isValid = false;
        } else {
            setPasswordError("");
        }

        if (!formData.gender) {
            setErrorMessage("Please select the teacher's gender");
            isValid = false;
        }

        if (!formData.teacher_type) {
            setErrorMessage("Please select the teacher's type");
            isValid = false;
        }

        if (formData.class_assignments.length === 0) {
            setClassValidationError("Please select at least one class");
            isValid = false;
        } else {
            setClassValidationError("");
        }

        const classWithoutSubjects =
            formData.class_assignments.some(
                (assignment) => assignment.subject_ids.length === 0
            );

        if (classWithoutSubjects) {
            setSubjectValidationError(
                "Please select at least one subject for every selected class"
            );
            isValid = false;
        } else {
            setSubjectValidationError("");
        }

        if (!isValid) return;

        const teacherData = {
            full_name: trimmedName,
            email: trimmedEmail.toLowerCase(),
            password: formData.password,
            gender: formData.gender,
            teacher_type: formData.teacher_type,
            ...(formData.teacher_type === "corper"
                ? { bio: formData.bio.trim() }
                : {}),
            class_assignments: formData.class_assignments.map(
                (assignment) => ({
                    class_id: Number(assignment.class_id),
                    subject_ids: assignment.subject_ids.map(Number)
                })
            )
        };

        setSuccessMessage("");
        setErrorMessage("");
        setRegisteredTeacher(null);

        try {
            setLoading(true);

            const response = await registerTeacher(teacherData);

            setSuccessMessage(
                response.message || "Teacher registered successfully."
            );
            setRegisteredTeacher(response.data);

            setFormData({
                full_name: "",
                email: "",
                password: "",
                gender: "",
                teacher_type: "",
                bio: "",
                class_assignments: []
            });

            setShowRegisterButton(false);
            setShowPassword(false);
            setClassValidationError("");
            setSubjectValidationError("");

        } catch (error) {
            setErrorMessage(
                error.response?.data?.message ||
                "Unable to register teacher. Please try again."
            );
        } finally {
            setLoading(false);
        }
    };

    return (
        <AdminLayout>
            <div className="teacher-registration-page">

                <div className="teacher-registration-header">
                    <div>
                        <h2>Register New Teacher</h2>
                        <p>Enter the teacher's details below.</p>
                    </div>

                    <button
                        type="button"
                        className="teacher-reg-back-btn"
                        onClick={() => navigate("/admin/teachers")}
                    >
                        <ArrowLeft size={17} />
                        Back to Teachers
                    </button>
                </div>

                <div className="teacher-registration-card">

                    {successMessage && (
                        <div className="teacher-success-message">
                            {successMessage}
                        </div>
                    )}

                    {errorMessage && (
                        <div className="teacher-error-message">
                            {errorMessage}
                        </div>
                    )}

                    {registeredTeacher && (
                        <div className="teacher-success-message">
                            <h3>Teacher Registered Successfully</h3>

                            <p>Name: {registeredTeacher.full_name}</p>
                            <p>Email: {registeredTeacher.email}</p>
                            <p>Gender: {registeredTeacher.gender}</p>

                            <p>
                                Type: {
                                    TEACHER_TYPE_LABELS[registeredTeacher.teacher_type] ||
                                    "Regular teacher"
                                }
                            </p>

                            {registeredTeacher.bio && (
                                <p>Bio: {registeredTeacher.bio}</p>
                            )}

                            <p>
                                Classes Assigned: {
                                    registeredTeacher.class_name?.join(", ") ||
                                    registeredTeacher.class_assignments
                                        ?.map((item) => item.class_name)
                                        .join(", ") ||
                                    "Not available"
                                }
                            </p>

                            <p>
                                Subjects: {
                                    registeredTeacher.subjects?.join(", ") ||
                                    registeredTeacher.class_assignments
                                        ?.map((item) => item.subject_name)
                                        .filter(Boolean)
                                        .join(", ") ||
                                    "See assignments"
                                }
                            </p>
                        </div>
                    )}

                    <form
                        className="teacher-registration-form"
                        onSubmit={handleSubmit}
                        onFocus={() => setShowRegisterButton(true)}
                    >

                        <div className="teacher-reg-section-title">
                            <UserRound size={18} />
                            <h4>Account Details</h4>
                        </div>

                        <div className="teacher-form-group">
                            <label htmlFor="full_name">
                                Teacher's Full Name
                            </label>

                            <input
                                type="text"
                                id="full_name"
                                name="full_name"
                                placeholder="Enter teacher's full name"
                                value={formData.full_name}
                                onChange={handleChange}
                                minLength={3}
                                required
                            />

                            {nameError && (
                                <p className="teacher-form-error">
                                    {nameError}
                                </p>
                            )}
                        </div>

                        <div className="teacher-form-group">
                            <label htmlFor="email">Email Address</label>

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
                                <p className="teacher-form-error">
                                    {emailError}
                                </p>
                            )}
                        </div>

                        <div className="teacher-form-group">
                            <label htmlFor="password">Password</label>

                            <div className="teacher-password-wrapper">
                                <input
                                    type={showPassword ? "text" : "password"}
                                    id="password"
                                    name="password"
                                    placeholder="Enter password"
                                    value={formData.password}
                                    onChange={handleChange}
                                    minLength={8}
                                    required
                                />

                                <button
                                    type="button"
                                    className="teacher-password-toggle"
                                    onClick={() => setShowPassword(!showPassword)}
                                    aria-label={
                                        showPassword ? "Hide password" : "Show password"
                                    }
                                >
                                    {showPassword
                                        ? <EyeOff size={19} />
                                        : <Eye size={19} />}
                                </button>
                            </div>

                            {passwordError && (
                                <p className="teacher-form-error">
                                    {passwordError}
                                </p>
                            )}
                        </div>

                        <div className="teacher-form-group">
                            <label htmlFor="gender">Gender</label>

                            <select
                                id="gender"
                                name="gender"
                                value={formData.gender}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select gender</option>
                                <option value="Male">Male</option>
                                <option value="Female">Female</option>
                            </select>
                        </div>

                        <div className="teacher-form-group">
                            <label htmlFor="teacher_type">Teacher Type</label>

                            <select
                                id="teacher_type"
                                name="teacher_type"
                                value={formData.teacher_type}
                                onChange={handleChange}
                                required
                            >
                                <option value="">Select teacher type</option>
                                <option value="regular">Regular teacher</option>
                                <option value="corper">Corper (NYSC)</option>
                            </select>
                        </div>

                        {formData.teacher_type === "corper" && (
                            <div className="teacher-form-group">
                                <label htmlFor="bio">Corper's Bio</label>

                                <textarea
                                    id="bio"
                                    name="bio"
                                    rows={5}
                                    maxLength={BIO_MAX}
                                    placeholder="Write a short bio about the corper"
                                    value={formData.bio}
                                    onChange={handleChange}
                                />

                                <p className="teacher-selected-count">
                                    {formData.bio.length} / {BIO_MAX} characters
                                </p>
                            </div>
                        )}

                        <div className="teacher-reg-section-title">
                            <BookOpen size={18} />
                            <h4>Classes and Subjects</h4>
                        </div>

                        <div className="teacher-form-group teacher-classes-group">
                            <label>Classes Assigned</label>

                            <p className="teacher-subjects-description">
                                Select all classes this teacher will teach.
                            </p>

                            {classesLoading ? (
                                <p>Loading school classes...</p>
                            ) : classesError ? (
                                <p className="teacher-form-error">
                                    {classesError}
                                </p>
                            ) : classes.length === 0 ? (
                                <p className="teacher-form-error">
                                    No school classes are available.
                                </p>
                            ) : (
                                <div className="teacher-class-options">
                                    {classes.map((schoolClass) => (
                                        <label
                                            key={schoolClass.id}
                                            className="teacher-class-option"
                                        >
                                            <input
                                                type="checkbox"
                                                checked={isClassSelected(schoolClass.id)}
                                                onChange={() =>
                                                    handleClassChange(schoolClass.id)
                                                }
                                            />

                                            <span>{schoolClass.class_name}</span>
                                        </label>
                                    ))}
                                </div>
                            )}

                            <p className="teacher-selected-count">
                                {formData.class_assignments.length} class(es) selected
                            </p>

                            {classValidationError && (
                                <p className="teacher-form-error">
                                    {classValidationError}
                                </p>
                            )}
                        </div>

                        <div className="teacher-form-group teacher-subjects-group">
                            <label>Subject Assignments</label>

                            <p className="teacher-subjects-description">
                                Select the subjects this teacher will teach
                                in each selected class.
                            </p>

                            {subjectsLoading ? (
                                <p>Loading school subjects...</p>
                            ) : subjectsError ? (
                                <p className="teacher-form-error">
                                    {subjectsError}
                                </p>
                            ) : subjects.length === 0 ? (
                                <p className="teacher-form-error">
                                    No school subjects are available.
                                </p>
                            ) : formData.class_assignments.length === 0 ? (
                                <p>
                                    Select at least one class above to assign subjects.
                                </p>
                            ) : (
                                formData.class_assignments.map((assignment) => {
                                    const schoolClass = classes.find(
                                        (item) =>
                                            Number(item.id) ===
                                            Number(assignment.class_id)
                                    );

                                    return (
                                        <div
                                            className="teacher-subject-category"
                                            key={assignment.class_id}
                                        >
                                            <h4>
                                                {schoolClass?.class_name || "Selected Class"}
                                            </h4>

                                            <p className="teacher-subjects-description">
                                                Select subjects for this class.
                                            </p>

                                            <div className="teacher-subject-options">
                                                {subjects.map((subject) => (
                                                    <label
                                                        className="teacher-subject-option"
                                                        key={subject.id}
                                                    >
                                                        <input
                                                            type="checkbox"
                                                            checked={assignment.subject_ids.includes(
                                                                Number(subject.id)
                                                            )}
                                                            onChange={() =>
                                                                handleSubjectChange(
                                                                    assignment.class_id,
                                                                    subject.id
                                                                )
                                                            }
                                                        />

                                                        <span>
                                                            {subject.subject_name}
                                                        </span>
                                                    </label>
                                                ))}
                                            </div>

                                            <p className="teacher-selected-count">
                                                {assignment.subject_ids.length} subject(s) selected
                                            </p>
                                        </div>
                                    );
                                })
                            )}

                            {subjectValidationError && (
                                <p className="teacher-form-error">
                                    {subjectValidationError}
                                </p>
                            )}
                        </div>

                        {showRegisterButton && (
                            <button
                                type="submit"
                                disabled={
                                    loading ||
                                    classesLoading ||
                                    subjectsLoading
                                }
                            >
                                {loading ? "Registering..." : "Register Teacher"}
                            </button>
                        )}

                    </form>
                </div>
            </div>
        </AdminLayout>
    );
}

export default TeacherRegistration;