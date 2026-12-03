
import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import AdminLayout from "../../../components/AdminLayout";

import {
    Users,
    UserRound,
    UserRoundPlus,
    GraduationCap,
    Search,
    Eye,
    Pencil,
    Trash2,
    BarChart3,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    RefreshCw
} from "lucide-react";

import {
    fetchAllStudents,
    fetchAllClasses,
    deleteStudentById
} from "../../../features/studentManagement/studentManagementSlice";

import "../../../styles/studentManagement.css";

const StudentManagement = () => {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // ======================================
    // REDUX STATE
    // ======================================

    const {
        students,
        classes,
        page,
        limit,
        total,
        totalPages,
        loading,
        error,
        deleting,
        deleteError,
        classesLoading,
        classesError
    } = useSelector((state) => state.studentManagement);

    // ======================================
    // LOCAL STATE
    // ======================================

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedClass, setSelectedClass] = useState("All Classes");

    // ======================================
    // FETCH STUDENTS AND CLASSES
    // ======================================

    useEffect(() => {
        dispatch(fetchAllStudents({ page: 1, limit: 20 }));
        dispatch(fetchAllClasses());
    }, [dispatch]);

    // ======================================
    // CLASS OPTIONS
    // ======================================

    const classOptions = useMemo(() => {
        return [
            "All Classes",
            ...classes.map((schoolClass) => schoolClass.class_name)
        ];
    }, [classes]);

    // ======================================
    // SEARCH AND FILTER
    // ======================================

    const filteredStudents = useMemo(() => {
        return students.filter((student) => {
            const search = searchTerm.trim().toLowerCase();

            const matchesSearch =
                (student.full_name || "").toLowerCase().includes(search) ||
                (student.admission_number || "").toLowerCase().includes(search);

            const matchesClass =
                selectedClass === "All Classes" ||
                student.class_name === selectedClass;

            return matchesSearch && matchesClass;
        });
    }, [students, searchTerm, selectedClass]);

    // ======================================
    // STUDENT STATISTICS
    // ======================================

    const maleStudents = students.filter(
        (student) => student.gender === "Male"
    ).length;

    const femaleStudents = students.filter(
        (student) => student.gender === "Female"
    ).length;

    // ======================================
    // PAGINATION
    // ======================================

    const handlePageChange = (newPage) => {
        if (newPage < 1 || newPage > totalPages || loading) {
            return;
        }

        dispatch(fetchAllStudents({ page: newPage, limit }));
    };

    // ======================================
    // REFRESH STUDENTS
    // ======================================

    const handleRefresh = () => {
        dispatch(fetchAllStudents({ page, limit }));
        dispatch(fetchAllClasses());
    };

    // ======================================
    // DELETE STUDENT
    // ======================================

    const handleDelete = async (student) => {
        const confirmDelete = window.confirm(
            `Are you sure you want to delete ${student.full_name}?`
        );

        if (!confirmDelete) return;

        try {
            await dispatch(deleteStudentById(student.id)).unwrap();

            const nextPage =
                students.length === 1 && page > 1
                    ? page - 1
                    : page;

            dispatch(
                fetchAllStudents({
                    page: nextPage,
                    limit
                })
            );
        } catch (error) {
            console.error("Delete student error:", error);
        }
    };

    // ======================================
    // LOADING STATE
    // ======================================

    if (loading && students.length === 0) {
        return (
            <AdminLayout>
                <div className="student-management">
                    <div className="student-empty-state">
                        <RefreshCw size={22} />
                        <p>Loading students...</p>
                    </div>
                </div>
            </AdminLayout>
        );
    }

    return (
        <AdminLayout>
            <div className="student-management">

                {/* PAGE HEADER */}

                <div className="student-page-header">
                    <div>
                        <h1>Student Management</h1>
                        <p>
                            Manage student records and academic information.
                        </p>
                    </div>

                    <div className="student-header-actions">

                        <button
                            className="student-statistics-btn"
                            onClick={() =>
                                navigate("/admin/students/statistics")
                            }
                        >
                            <BarChart3 size={18} />
                            Statistics
                        </button>

                        <button
                            className="student-add-btn"
                            onClick={() =>
                                navigate("/admin/students/register")
                            }
                        >
                            <UserRoundPlus size={18} />
                            Register Student
                        </button>

                    </div>
                </div>

                {/* ERROR MESSAGES */}

                {error && (
                    <div className="student-empty-state">
                        <p>{error}</p>

                        <button onClick={handleRefresh}>
                            Try Again
                        </button>
                    </div>
                )}

                {deleteError && (
                    <div className="student-empty-state">
                        <p>{deleteError}</p>
                    </div>
                )}

                {classesError && (
                    <div className="student-empty-state">
                        <p>{classesError}</p>

                        <button onClick={() => dispatch(fetchAllClasses())}>
                            Retry Loading Classes
                        </button>
                    </div>
                )}

                {/* STATISTICS CARDS */}

                <div className="student-stats-grid">

                    <div className="student-stat-card">
                        <div className="student-stat-icon green">
                            <Users size={23} />
                        </div>

                        <div>
                            <p>Total Students</p>
                            <h2>{total}</h2>
                        </div>
                    </div>

                    <div className="student-stat-card">
                        <div className="student-stat-icon orange">
                            <GraduationCap size={23} />
                        </div>

                        <div>
                            <p>Male Students</p>
                            <h2>{maleStudents}</h2>
                        </div>
                    </div>

                    <div className="student-stat-card">
                        <div className="student-stat-icon purple">
                            <UserRound size={23} />
                        </div>

                        <div>
                            <p>Female Students</p>
                            <h2>{femaleStudents}</h2>
                        </div>
                    </div>

                    <div className="student-stat-card">
                        <div className="student-stat-icon blue">
                            <UserRoundPlus size={23} />
                        </div>

                        <div>
                            <p>Classes</p>
                            <h2>{classesLoading ? "..." : classes.length}</h2>
                        </div>
                    </div>

                </div>

                {/* STUDENT RECORDS */}

                <div className="student-records-section">

                    <div className="student-records-heading">
                        <div>
                            <h2>All Students</h2>
                            <p>
                                View and manage registered students.
                            </p>
                        </div>

                        <span className="student-count">
                            {total} Students
                        </span>
                    </div>

                    {/* SEARCH AND FILTER */}

                    <div className="student-filter-row">

                        <div className="student-search-box">
                            <Search size={19} />

                            <input
                                type="text"
                                placeholder="Search name or admission number..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>

                        <div className="student-class-filter">
                            <select
                                value={selectedClass}
                                onChange={(event) =>
                                    setSelectedClass(event.target.value)
                                }
                                disabled={classesLoading}
                            >
                                {classOptions.map((className) => (
                                    <option
                                        key={className}
                                        value={className}
                                    >
                                        {className}
                                    </option>
                                ))}
                            </select>

                            <ChevronDown size={17} />
                        </div>

                        <button
                            type="button"
                            title="Refresh students"
                            onClick={handleRefresh}
                            disabled={loading}
                        >
                            <RefreshCw
                                size={18}
                                className={loading ? "spin" : ""}
                            />
                        </button>

                    </div>

                    {/* STUDENTS TABLE */}

                    <div className="student-table-wrapper">

                        <table className="student-table">

                            <thead>
                                <tr>
                                    <th>Student</th>
                                    <th>Admission Number</th>
                                    <th>Gender</th>
                                    <th>Class</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {loading ? (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="student-empty-state"
                                        >
                                            Loading students...
                                        </td>
                                    </tr>
                                ) : filteredStudents.length > 0 ? (

                                    filteredStudents.map((student) => (

                                        <tr key={student.id}>

                                            <td>
                                                <div className="student-name-cell">

                                                    <div className="student-avatar">
                                                        {(student.full_name || "S")
                                                            .charAt(0)
                                                            .toUpperCase()}
                                                    </div>

                                                    <strong>
                                                        {student.full_name}
                                                    </strong>

                                                </div>
                                            </td>

                                            <td>
                                                {student.admission_number}
                                            </td>

                                            <td>
                                                {student.gender}
                                            </td>

                                            <td>
                                                <span className="student-class-badge">
                                                    {student.class_name || "Not assigned"}
                                                </span>
                                            </td>

                                            <td>
                                                <div className="student-actions">

                                                    <button
                                                        title="View Student"
                                                        onClick={() =>
                                                            navigate(
                                                                `/admin/students/${student.id}`
                                                            )
                                                        }
                                                    >
                                                        <Eye size={17} />
                                                    </button>

                                                    <button
                                                        title="Edit Student"
                                                        onClick={() =>
                                                            navigate(
                                                                `/admin/students/${student.id}/edit`
                                                            )
                                                        }
                                                    >
                                                        <Pencil size={17} />
                                                    </button>

                                                    <button
                                                        title="Delete Student"
                                                        className="student-delete-btn"
                                                        disabled={deleting}
                                                        onClick={() =>
                                                            handleDelete(student)
                                                        }
                                                    >
                                                        <Trash2 size={17} />
                                                    </button>

                                                </div>
                                            </td>

                                        </tr>

                                    ))

                                ) : (

                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="student-empty-state"
                                        >
                                            No students found.
                                        </td>
                                    </tr>

                                )}

                            </tbody>

                        </table>

                    </div>

                    {/* PAGINATION */}

                    <div className="student-pagination">

                        <p>
                            Showing {filteredStudents.length} of {total} students
                        </p>

                        <div className="student-pagination-actions">

                            <button
                                disabled={page <= 1 || loading}
                                onClick={() => handlePageChange(page - 1)}
                            >
                                <ChevronLeft size={17} />
                                Previous
                            </button>

                            <span>
                                Page {page} of {totalPages || 1}
                            </span>

                            <button
                                disabled={
                                    page >= totalPages || loading || totalPages === 0
                                }
                                onClick={() => handlePageChange(page + 1)}
                            >
                                Next
                                <ChevronRight size={17} />
                            </button>

                        </div>

                    </div>

                </div>

            </div>
        </AdminLayout>
    );
};

export default StudentManagement;
