
import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    ArrowLeft,
    Save,
    UserRound,
    Mail,
    Users,
    BookOpen,
    ShieldCheck,
    Check
} from "lucide-react";

import AdminLayout from "../../../components/AdminLayout";
import "../../../styles/teacherManagement.css";

import {
    fetchTeacherById,
    updateTeacherById,
    clearSelectedTeacher
} from "../../../features/teacherManagement/teacherManagementSlice";

const availableClasses = [
    "ECC1",
    "ECC2",
    "ECC3",
    "Primary 1",
    "Primary 2",
    "Primary 3",
    "Primary 4",
    "Primary 5",
    "Primary 6"
];

const availableSubjects = [
    "Mathematics",
    "English",
    "Basic Science",
    "Social Studies",
    "Computer Studies",
    "Civic Education",
    "Literacy",
    "Numeracy"
];

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase() || "?";


// ========================================
// MAIN PAGE
// ========================================

function EditTeacher() {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    const {
        selectedTeacher,
        detailsLoading,
        detailsError,
        updating,
        updateError
    } = useSelector((state) => state.teacherManagement);

    // Fetch teacher information
    useEffect(() => {
        dispatch(fetchTeacherById(id));

        return () => {
            dispatch(clearSelectedTeacher());
        };
    }, [dispatch, id]);

    // Loading state
    if (detailsLoading) {
        return (
            <AdminLayout>
                <div className="teacher-management-page">
                    <div className="teacher-empty-state">
                        Loading teacher information...
                    </div>
                </div>
            </AdminLayout>
        );
    }

    // Error state
    if (detailsError || !selectedTeacher) {
        return (
            <AdminLayout>
                <div className="teacher-management-page">

                    <div className="teacher-page-heading">
                        <div>
                            <h2>Edit Teacher</h2>
                            <p>Unable to load teacher information.</p>
                        </div>

                        <button
                            type="button"
                            className="teacher-back-btn"
                            onClick={() => navigate("/admin/teachers")}
                        >
                            <ArrowLeft size={17} />
                            Back to Teachers
                        </button>
                    </div>

                    <div className="teacher-empty-state">
                        {detailsError || "No teacher found with this ID."}
                    </div>

                </div>
            </AdminLayout>
        );
    }

    // Render the form only after teacher information is available.
    return (
        <EditTeacherForm
            key={id}
            id={id}
            selectedTeacher={selectedTeacher}
            updating={updating}
            updateError={updateError}
        />
    );
}


// ========================================
// TEACHER EDIT FORM
// ========================================

function EditTeacherForm({
    id,
    selectedTeacher,
    updating,
    updateError
}) {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Initialize form directly from the loaded teacher.
    const [formData, setFormData] = useState(() => ({
        full_name: selectedTeacher.full_name || "",
        email: selectedTeacher.email || "",
        gender: selectedTeacher.gender || "Male",
        classes: selectedTeacher.class_name || [],
        subjects: selectedTeacher.subjects || [],
        status: selectedTeacher.status?.toLowerCase() || "active"
    }));

    const [formError, setFormError] = useState("");

    // Handle input changes
    const handleChange = (event) => {
        const { name, value } = event.target;

        setFormData((previousData) => ({
            ...previousData,
            [name]: value
        }));

        setFormError("");
    };

    // Add or remove classes and subjects
    const toggleItem = (field, item) => {
        setFormData((previousData) => {
            const alreadySelected = previousData[field].includes(item);

            return {
                ...previousData,
                [field]: alreadySelected
                    ? previousData[field].filter((value) => value !== item)
                    : [...previousData[field], item]
            };
        });

        setFormError("");
    };

    // Save teacher information
    const handleSubmit = async (event) => {
        event.preventDefault();

        setFormError("");

        if (!formData.full_name.trim()) {
            setFormError("Please enter the teacher's full name.");
            return;
        }

        if (!formData.email.trim()) {
            setFormError("Please enter the teacher's email address.");
            return;
        }

        if (formData.classes.length === 0) {
            setFormError("Please select at least one class.");
            return;
        }

        if (formData.subjects.length === 0) {
            setFormError("Please select at least one subject.");
            return;
        }

        try {
            await dispatch(
                updateTeacherById({
                    teacherId: id,
                    teacherData: formData
                })
            ).unwrap();

            alert("Teacher details updated successfully!");

            navigate(`/admin/teachers/${id}`);

        } catch (error) {
            setFormError(
                error || "Unable to update teacher information."
            );
        }
    };

    return (
        <AdminLayout>
            <div className="teacher-management-page">

                {/* Page Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Edit Teacher</h2>
                        <p>Update teacher information and assignments.</p>
                    </div>

                    <button
                        type="button"
                        className="teacher-back-btn"
                        onClick={() => navigate(`/admin/teachers/${id}`)}
                    >
                        <ArrowLeft size={17} />
                        Back to Details
                    </button>
                </div>

                <div className="teacher-edit-layout">

                    {/* Live Summary */}
                    <aside className="teacher-edit-summary">

                        <div className="teacher-profile-avatar">
                            {getInitials(formData.full_name)}
                        </div>

                        <h3>{formData.full_name || "Unnamed Teacher"}</h3>

                        <p>{formData.email || "No email"}</p>

                        <div className="teacher-badge-row">
                            <span
                                className={`teacher-status ${formData.status}`}
                            >
                                {formData.status}
                            </span>
                        </div>

                        <div className="teacher-summary-stats">
                            <div>
                                <strong>{formData.classes.length}</strong>
                                <span>Classes</span>
                            </div>

                            <div>
                                <strong>{formData.subjects.length}</strong>
                                <span>Subjects</span>
                            </div>
                        </div>

                    </aside>

                    {/* Edit Form */}
                    <div className="teacher-edit-card">

                        <div className="teacher-edit-heading">
                            <div className="teacher-edit-icon">
                                <UserRound size={23} />
                            </div>

                            <div>
                                <h3>Teacher Information</h3>
                                <p>Edit the teacher's details below.</p>
                            </div>
                        </div>

                        <form onSubmit={handleSubmit}>

                            {/* Personal Information */}
                            <div className="teacher-edit-section">

                                <div className="teacher-edit-section-title">
                                    <UserRound size={18} />
                                    <h4>Personal Information</h4>
                                </div>

                                <div className="teacher-edit-grid">

                                    <div className="teacher-form-group">
                                        <label htmlFor="full_name">
                                            Full Name
                                        </label>

                                        <div className="teacher-input-wrapper">
                                            <UserRound size={17} />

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

                                    <div className="teacher-form-group">
                                        <label htmlFor="email">
                                            Email Address
                                        </label>

                                        <div className="teacher-input-wrapper">
                                            <Mail size={17} />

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

                                    <div className="teacher-form-group">
                                        <label htmlFor="gender">
                                            Gender
                                        </label>

                                        <div className="teacher-input-wrapper">
                                            <Users size={17} />

                                            <select
                                                id="gender"
                                                name="gender"
                                                value={formData.gender}
                                                onChange={handleChange}
                                                required
                                            >
                                                <option value="Male">Male</option>
                                                <option value="Female">Female</option>
                                            </select>
                                        </div>
                                    </div>

                                    <div className="teacher-form-group">
                                        <label htmlFor="status">
                                            Teacher Status
                                        </label>

                                        <div className="teacher-input-wrapper">
                                            <ShieldCheck size={17} />

                                            <select
                                                id="status"
                                                name="status"
                                                value={formData.status}
                                                onChange={handleChange}
                                            >
                                                <option value="active">Active</option>
                                                <option value="suspended">Suspended</option>
                                                <option value="retired">Retired</option>
                                                <option value="transferred">Transferred</option>
                                            </select>
                                        </div>
                                    </div>

                                </div>
                            </div>

                            {/* Teaching Assignments */}
                            <div className="teacher-edit-section">

                                <div className="teacher-edit-section-title">
                                    <BookOpen size={18} />
                                    <h4>Teaching Assignments</h4>
                                </div>

                                <div className="teacher-edit-grid single">

                                    {/* Assigned Classes */}
                                    <div className="teacher-form-group">
                                        <label>
                                            <Users size={15} />
                                            Assigned Classes
                                        </label>

                                        <div className="teacher-chip-select">
                                            {availableClasses.map((className) => {
                                                const selected =
                                                    formData.classes.includes(className);

                                                return (
                                                    <button
                                                        type="button"
                                                        key={className}
                                                        className={`teacher-select-chip ${selected ? "selected" : ""}`}
                                                        aria-pressed={selected}
                                                        onClick={() =>
                                                            toggleItem("classes", className)
                                                        }
                                                    >
                                                        {selected && <Check size={14} />}
                                                        {className}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <small>
                                            Tap a class to select or remove it.
                                        </small>
                                    </div>

                                    {/* Assigned Subjects */}
                                    <div className="teacher-form-group">
                                        <label>
                                            <BookOpen size={15} />
                                            Assigned Subjects
                                        </label>

                                        <div className="teacher-chip-select">
                                            {availableSubjects.map((subject) => {
                                                const selected =
                                                    formData.subjects.includes(subject);

                                                return (
                                                    <button
                                                        type="button"
                                                        key={subject}
                                                        className={`teacher-select-chip ${selected ? "selected" : ""}`}
                                                        aria-pressed={selected}
                                                        onClick={() =>
                                                            toggleItem("subjects", subject)
                                                        }
                                                    >
                                                        {selected && <Check size={14} />}
                                                        {subject}
                                                    </button>
                                                );
                                            })}
                                        </div>

                                        <small>
                                            Tap a subject to select or remove it.
                                        </small>
                                    </div>

                                </div>
                            </div>

                            {/* Error Message */}
                            {(formError || updateError) && (
                                <div className="teacher-empty-state">
                                    {formError || updateError}
                                </div>
                            )}

                            {/* Form Actions */}
                            <div className="teacher-edit-actions">

                                <button
                                    type="button"
                                    className="teacher-cancel-btn"
                                    disabled={updating}
                                    onClick={() => navigate(`/admin/teachers/${id}`)}
                                >
                                    Cancel
                                </button>

                                <button
                                    type="submit"
                                    className="teacher-save-btn"
                                    disabled={updating}
                                >
                                    <Save size={17} />

                                    {updating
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
}

export default EditTeacher;
