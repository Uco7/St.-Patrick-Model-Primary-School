import { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    ArrowLeft,
    Save,
    UserRound,
    GraduationCap,
    RefreshCw
} from "lucide-react";

import {
    fetchStudentById,
    updateStudentById,
    clearSelectedStudent
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentManagement.css";

const EditStudent = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();
    const { id } = useParams();

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        selectedStudent,
        detailsLoading,
        detailsError,
        updating,
        updateError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // LOCAL STATE
    // ======================================

    // Becomes true once the first request for this page has finished,
    // so the error screen never flashes before the data arrives.
    const [hasRequested, setHasRequested] = useState(false);

    const [student, setStudent] = useState({
        full_name: "",
        admission_number: "",
        gender: "",
        date_of_birth: "",
        class_name: ""
    });

    // ======================================
    // CLASS OPTIONS
    // ======================================

    const classes = [
        "Primary 1",
        "Primary 2",
        "Primary 3",
        "Primary 4",
        "Primary 5",
        "Primary 6"
    ];

    // ======================================
    // FETCH STUDENT
    // ======================================

    useEffect(() => {
        let active = true;

        dispatch(clearSelectedStudent());

        dispatch(fetchStudentById(id)).finally(() => {
            if (active) setHasRequested(true);
        });

        return () => {
            active = false;
            dispatch(clearSelectedStudent());
        };
    }, [dispatch, id]);

    // ======================================
    // POPULATE FORM
    // (done during render when the record arrives, not in an effect)
    // ======================================

    const [syncedStudent, setSyncedStudent] = useState(null);

    if (
        selectedStudent &&
        String(selectedStudent.id) === String(id) &&
        selectedStudent !== syncedStudent
    ) {
        setSyncedStudent(selectedStudent);

        setStudent({
            full_name: selectedStudent.full_name || "",
            admission_number: selectedStudent.admission_number || "",
            gender: selectedStudent.gender || "",
            date_of_birth: selectedStudent.date_of_birth
                ? String(selectedStudent.date_of_birth).slice(0, 10)
                : "",
            class_name: selectedStudent.class_name || ""
        });
    }

    // ======================================
    // HANDLE INPUT CHANGES
    // ======================================

    const handleChange = (event) => {
        const { name, value } = event.target;

        setStudent((previousStudent) => ({
            ...previousStudent,
            [name]: value
        }));
    };

    // ======================================
    // SUBMIT UPDATED STUDENT
    // ======================================

    const handleSubmit = async (event) => {
        event.preventDefault();

        if (!student.full_name.trim()) {
            return;
        }

        if (!student.class_name) {
            return;
        }

        const studentData = {
            full_name: student.full_name.trim(),
            class_name: student.class_name,
            date_of_birth: student.date_of_birth || null
        };

        try {
            await dispatch(
                updateStudentById({
                    studentId: id,
                    studentData
                })
            ).unwrap();

            window.alert("Student information updated successfully.");

            navigate(`/admin/students/${id}`);

        } catch (error) {
            console.error("Update student error:", error);
        }
    };

    // ======================================
    // LOADING STATE
    // ======================================

    if (!hasRequested || detailsLoading) {
        return (
            <AdminLayout>
                <div className="student-management">
                    <div className="student-empty-state">
                        <RefreshCw size={22} />
                        <p>Loading student information...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    // ======================================
    // FETCH ERROR STATE
    // ======================================

    if (detailsError || !selectedStudent) {
        return (
            <AdminLayout>
                <div className="student-management">

                    <div className="student-page-header">
                        <div>
                            <h1>Edit Student</h1>
                            <p>Unable to retrieve student information.</p>
                        </div>

                        <button
                            className="student-statistics-btn"
                            onClick={() => navigate("/admin/students")}
                        >
                            <ArrowLeft size={18} />
                            Back to Students
                        </button>
                    </div>

                    <div className="student-empty-state">
                        <p>{detailsError || "Student not found."}</p>

                        <button
                            onClick={() => {
                                dispatch(fetchStudentById(id));
                            }}
                        >
                            Try Again
                        </button>
                    </div>

                </div>
            </AdminLayout>
        );
    }

    // ======================================
    // MAIN COMPONENT
    // ======================================

    return (
        <AdminLayout>
            <div className="student-management">

                {/* PAGE HEADER */}

                <div className="student-page-header">
                    <div>
                        <h1>Edit Student</h1>
                        <p>
                            Update the student's personal and academic information.
                        </p>
                    </div>

                    <button
                        className="student-statistics-btn"
                        onClick={() => navigate(`/admin/students/${id}`)}
                    >
                        <ArrowLeft size={18} />
                        Back to Details
                    </button>
                </div>

                {/* EDIT FORM */}

                <form
                    className="student-edit-form"
                    onSubmit={handleSubmit}
                >

                    {/* PERSONAL INFORMATION */}

                    <div className="student-details-card">

                        <div className="student-details-heading">
                            <UserRound size={20} />
                            <h2>Personal Information</h2>
                        </div>

                        <div className="student-edit-grid">

                            <div className="student-form-group">
                                <label>Full Name</label>

                                <input
                                    type="text"
                                    name="full_name"
                                    value={student.full_name}
                                    onChange={handleChange}
                                    placeholder="Enter student's full name"
                                    required
                                />
                            </div>

                            <div className="student-form-group">
                                <label>Admission Number</label>

                                <input
                                    type="text"
                                    value={student.admission_number}
                                    disabled
                                />
                            </div>

                            <div className="student-form-group">
                                <label>Gender</label>

                                <input
                                    type="text"
                                    value={student.gender}
                                    disabled
                                />
                            </div>

                            <div className="student-form-group">
                                <label>Date of Birth</label>

                                <input
                                    type="date"
                                    name="date_of_birth"
                                    value={student.date_of_birth}
                                    onChange={handleChange}
                                />
                            </div>

                        </div>

                    </div>

                    {/* ACADEMIC INFORMATION */}

                    <div className="student-details-card">

                        <div className="student-details-heading">
                            <GraduationCap size={20} />
                            <h2>Academic Information</h2>
                        </div>

                        <div className="student-edit-grid">

                            <div className="student-form-group">
                                <label>Current Class</label>

                                <select
                                    name="class_name"
                                    value={student.class_name}
                                    onChange={handleChange}
                                    required
                                >
                                    <option value="">
                                        Select class
                                    </option>

                                    {classes.map((className) => (
                                        <option
                                            key={className}
                                            value={className}
                                        >
                                            {className}
                                        </option>
                                    ))}
                                </select>
                            </div>

                        </div>

                    </div>

                    {/* UPDATE ERROR */}

                    {updateError && (
                        <div className="student-empty-state">
                            <p>{updateError}</p>
                        </div>
                    )}

                    {/* FORM ACTIONS */}

                    <div className="student-edit-actions">

                        <button
                            type="button"
                            className="student-cancel-btn"
                            disabled={updating}
                            onClick={() =>
                                navigate(`/admin/students/${id}`)
                            }
                        >
                            Cancel
                        </button>

                        <button
                            type="submit"
                            className="student-save-btn"
                            disabled={updating}
                        >
                            {updating ? (
                                <>
                                    <RefreshCw size={18} />
                                    Saving...
                                </>
                            ) : (
                                <>
                                    <Save size={18} />
                                    Save Changes
                                </>
                            )}
                        </button>

                    </div>

                </form>

            </div>
        </AdminLayout>
    );
};

export default EditStudent;