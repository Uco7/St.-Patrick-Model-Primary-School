
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    Users,
    UserCheck,
    UserX,
    UserRound,
    Plus,
    Search,
    MoreVertical,
    Eye,
    Pencil,
    KeyRound,
    GraduationCap
} from "lucide-react";

import AdminLayout from "../../../components/AdminLayout";
import "../../../styles/teacherManagement.css";

import {
    fetchAllTeachers
} from "../../../features/teacherManagement/teacherManagementSlice";

const DROPDOWN_WIDTH = 200;
const DROPDOWN_HEIGHT = 150;

const getInitials = (name = "") =>
    name
        .split(" ")
        .filter(Boolean)
        .map((word) => word[0])
        .slice(0, 2)
        .join("")
        .toUpperCase();

function TeacherManagement() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    // Get teacher data from Redux
    const {
        teachers,
        loading,
        error,
        total
    } = useSelector((state) => state.teacherManagement);

    const [searchTerm, setSearchTerm] = useState("");
    const [statusFilter, setStatusFilter] = useState("All");

    // Dropdown state
    const [openDropdown, setOpenDropdown] = useState(null);

    const [dropdownPosition, setDropdownPosition] = useState({
        top: 0,
        left: 0
    });

    // Fetch teachers when the page opens
    useEffect(() => {
        dispatch(fetchAllTeachers({ page: 1, limit: 20 }));
    }, [dispatch]);

    // Calculate statistics from actual backend records
    const statistics = [
        {
            title: "Total Teachers",
            value: total,
            icon: Users,
            color: "green"
        },
        {
            title: "Active Teachers",
            value: teachers.filter(
                (teacher) => teacher.status?.toLowerCase() === "active"
            ).length,
            icon: UserCheck,
            color: "blue"
        },
        {
            title: "Suspended Teachers",
            value: teachers.filter(
                (teacher) => teacher.status?.toLowerCase() === "suspended"
            ).length,
            icon: UserX,
            color: "orange"
        },
        {
            title: "Retired / Transferred",
            value: teachers.filter((teacher) =>
                ["retired", "transferred"].includes(
                    teacher.status?.toLowerCase()
                )
            ).length,
            icon: UserRound,
            color: "purple"
        }
    ];

    // Close dropdown on outside click, scroll, resize or Escape
    useEffect(() => {
        if (openDropdown === null) return;

        const close = () => setOpenDropdown(null);

        const handleOutsideClick = (event) => {
            if (!event.target.closest(".teacher-action-cell")) {
                close();
            }
        };

        const handleEscape = (event) => {
            if (event.key === "Escape") close();
        };

        document.addEventListener("mousedown", handleOutsideClick);
        document.addEventListener("keydown", handleEscape);
        window.addEventListener("scroll", close, true);
        window.addEventListener("resize", close);

        return () => {
            document.removeEventListener("mousedown", handleOutsideClick);
            document.removeEventListener("keydown", handleEscape);
            window.removeEventListener("scroll", close, true);
            window.removeEventListener("resize", close);
        };
    }, [openDropdown]);

    // Open/close dropdown and position it next to the clicked button
    const toggleDropdown = (event, teacherId) => {
        if (openDropdown === teacherId) {
            setOpenDropdown(null);
            return;
        }

        const rect = event.currentTarget.getBoundingClientRect();

        const opensUpward =
            rect.bottom + DROPDOWN_HEIGHT + 8 > window.innerHeight;

        const top = opensUpward
            ? rect.top - DROPDOWN_HEIGHT - 6
            : rect.bottom + 6;

        const left = Math.max(
            8,
            Math.min(
                rect.right - DROPDOWN_WIDTH,
                window.innerWidth - DROPDOWN_WIDTH - 8
            )
        );

        setDropdownPosition({ top, left });
        setOpenDropdown(teacherId);
    };

    // Search and filter teachers
    const filteredTeachers = teachers.filter((teacher) => {
        const term = searchTerm.trim().toLowerCase();

        const matchesSearch =
            teacher.full_name?.toLowerCase().includes(term) ||
            teacher.email?.toLowerCase().includes(term);

        const matchesStatus =
            statusFilter === "All" ||
            teacher.status?.toLowerCase() === statusFilter.toLowerCase();

        return matchesSearch && matchesStatus;
    });

    return (
        <AdminLayout>
            <div className="teacher-management-page">

                {/* Page Heading */}
                <div className="teacher-page-heading">
                    <div>
                        <h2>Teacher Management</h2>
                        <p>Manage teachers and their school assignments.</p>
                    </div>

                    <button
                        type="button"
                        className="teacher-add-btn"
                        onClick={() => navigate("/admin/teachers/register")}
                    >
                        <Plus size={18} />
                        Add New Teacher
                    </button>
                </div>

                {/* Statistics */}
                <div className="teacher-statistics-grid">
                    {statistics.map((item, index) => {
                        const Icon = item.icon;

                        return (
                            <div className="teacher-stat-card" key={index}>
                                <div className={`teacher-stat-icon ${item.color}`}>
                                    <Icon size={23} />
                                </div>

                                <div>
                                    <p>{item.title}</p>
                                    <h3>{item.value}</h3>
                                </div>
                            </div>
                        );
                    })}
                </div>

                {/* Teachers Table */}
                <div className="teacher-table-container">

                    <div className="teacher-table-header">
                        <div>
                            <h3>All Teachers</h3>
                            <p>View and manage registered teachers.</p>
                        </div>

                        <button
                            type="button"
                            className="teacher-statistics-btn"
                            onClick={() => navigate("/admin/teachers/statistics")}
                        >
                            <GraduationCap size={17} />
                            View Statistics
                        </button>
                    </div>

                    {/* Search and Filter */}
                    <div className="teacher-table-controls">

                        <div className="teacher-search-box">
                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search by name or email..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>

                        <select
                            value={statusFilter}
                            onChange={(event) =>
                                setStatusFilter(event.target.value)
                            }
                            className="teacher-status-filter"
                        >
                            <option value="All">All Statuses</option>
                            <option value="Active">Active</option>
                            <option value="Suspended">Suspended</option>
                            <option value="Retired">Retired</option>
                            <option value="Transferred">Transferred</option>
                        </select>

                    </div>

                    {/* Loading and error states */}
                    {loading && (
                        <div className="teacher-empty-state">
                            Loading teachers...
                        </div>
                    )}

                    {!loading && error && (
                        <div className="teacher-empty-state">
                            {error}

                            <button
                                type="button"
                                onClick={() =>
                                    dispatch(
                                        fetchAllTeachers({
                                            page: 1,
                                            limit: 20
                                        })
                                    )
                                }
                            >
                                Try Again
                            </button>
                        </div>
                    )}

                    {/* Table */}
                    {!loading && !error && (
                        <div className="teacher-table-scroll">
                            <table className="teacher-management-table">

                                <thead>
                                    <tr>
                                        <th>Teacher</th>
                                        <th>Gender</th>
                                        <th>Classes</th>
                                        <th>Subjects</th>
                                        <th>Status</th>
                                        <th>Action</th>
                                    </tr>
                                </thead>

                                <tbody>
                                    {filteredTeachers.map((teacher) => (

                                        <tr key={teacher.id}>

                                            <td className="cell-teacher">
                                                <div className="teacher-name-cell">
                                                    <div className="teacher-avatar">
                                                        {getInitials(teacher.full_name)}
                                                    </div>

                                                    <div className="teacher-name-text">
                                                        <strong>{teacher.full_name}</strong>
                                                        <span>{teacher.email}</span>
                                                    </div>
                                                </div>
                                            </td>

                                            <td className="cell-gender" data-label="Gender">
                                                {teacher.gender}
                                            </td>

                                            <td className="cell-classes" data-label="Classes">
                                                <div className="teacher-tags">
                                                    {(teacher.class_name || []).map(
                                                        (className) => (
                                                            <span key={className}>
                                                                {className}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </td>

                                            <td className="cell-subjects" data-label="Subjects">
                                                <div className="teacher-tags">
                                                    {(teacher.subjects || []).map(
                                                        (subject) => (
                                                            <span key={subject}>
                                                                {subject}
                                                            </span>
                                                        )
                                                    )}
                                                </div>
                                            </td>

                                            <td className="cell-status" data-label="Status">
                                                <span
                                                    className={`teacher-status ${teacher.status?.toLowerCase()}`}
                                                >
                                                    {teacher.status}
                                                </span>
                                            </td>

                                            <td className="cell-actions teacher-action-cell">

                                                <button
                                                    type="button"
                                                    className="teacher-more-btn"
                                                    title="More actions"
                                                    aria-label={`More actions for ${teacher.full_name}`}
                                                    onClick={(event) =>
                                                        toggleDropdown(event, teacher.id)
                                                    }
                                                >
                                                    <MoreVertical size={20} />
                                                </button>

                                                {openDropdown === teacher.id && (
                                                    <div
                                                        className="teacher-action-dropdown"
                                                        style={{
                                                            top: dropdownPosition.top,
                                                            left: dropdownPosition.left
                                                        }}
                                                    >

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setOpenDropdown(null);
                                                                navigate(
                                                                    `/admin/teachers/${teacher.id}`
                                                                );
                                                            }}
                                                        >
                                                            <Eye size={15} />
                                                            View Details
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setOpenDropdown(null);
                                                                navigate(
                                                                    `/admin/teachers/${teacher.id}/edit`
                                                                );
                                                            }}
                                                        >
                                                            <Pencil size={15} />
                                                            Edit Teacher
                                                        </button>

                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                setOpenDropdown(null);
                                                                navigate(
                                                                    `/admin/teachers/${teacher.id}/change-password`
                                                                );
                                                            }}
                                                        >
                                                            <KeyRound size={15} />
                                                            Change Password
                                                        </button>

                                                    </div>
                                                )}

                                            </td>

                                        </tr>
                                    ))}
                                </tbody>

                            </table>

                            {filteredTeachers.length === 0 && (
                                <div className="teacher-empty-state">
                                    No teachers found.
                                </div>
                            )}
                        </div>
                    )}

                    <div className="teacher-table-footer">
                        Showing {filteredTeachers.length} of {total} teachers
                    </div>

                </div>

            </div>
        </AdminLayout>
    );
}

export default TeacherManagement;
