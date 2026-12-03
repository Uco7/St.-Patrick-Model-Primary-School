
import {
    Users,
    UserCheck,
    UserX,
    ShieldCheck,
    Plus,
    Search,
    MoreVertical,
    KeyRound
} from "lucide-react";

import { useState, useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";

import AdminLayout from "../../components/AdminLayout";
import "../../styles/adminManagement.css";

import {
    fetchAllAdmins,
    fetchAdminStatistics,
    deactivateAdminAccount,
    reactivateAdminAccount,
    deleteAdminAccount
} from "../../features/adminManagement/adminManagementSlice";

const DROPDOWN_WIDTH = 190;
const DROPDOWN_HEIGHT = 230;

function AdminManagement() {

    const dispatch = useDispatch();
    const navigate = useNavigate();

    // Redux state
    const {
        admins = [],
        statistics,
        loading,
        statisticsLoading,
        error,
        statisticsError,
        actionLoading,
        actionError
    } = useSelector((state) => state.adminManagement);

    // Local UI state
    const [openDropdown, setOpenDropdown] = useState(null);

    const [dropdownPosition, setDropdownPosition] = useState({
        top: 0,
        left: 0
    });

    const [searchTerm, setSearchTerm] = useState("");

    // Fetch administrators and statistics
    useEffect(() => {
        dispatch(fetchAllAdmins());
        dispatch(fetchAdminStatistics());
    }, [dispatch]);

    // Close dropdown on outside click, scroll, resize or Escape
    useEffect(() => {

        if (openDropdown === null) return;

        const close = () => setOpenDropdown(null);

        const handleOutsideClick = (e) => {
            if (!e.target.closest(".admin-action-cell")) {
                close();
            }
        };

        const handleEscape = (e) => {
            if (e.key === "Escape") close();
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

    // Open and position dropdown
    const toggleDropdown = (event, adminId) => {

        if (openDropdown === adminId) {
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
        setOpenDropdown(adminId);
    };

    // View administrator details
    const handleViewAdmin = (adminId) => {
        setOpenDropdown(null);
        navigate(`/admin/management/${adminId}`);
    };

    // Edit administrator
    const handleEditAdmin = (adminId) => {
        setOpenDropdown(null);
        navigate(`/admin/management/${adminId}/edit`);
    };

    // Change administrator password
    const handleChangePassword = (adminId) => {
        setOpenDropdown(null);
        navigate(`/admin/management/${adminId}/change-password`);
    };

    // Deactivate administrator
    const handleDeactivateAdmin = async (admin) => {

        const confirmed = window.confirm(
            `Are you sure you want to deactivate ${admin.full_name}?`
        );

        if (!confirmed) return;

        try {
            await dispatch(
                deactivateAdminAccount(admin.id)
            ).unwrap();

            setOpenDropdown(null);

            window.alert("Administrator deactivated successfully.");

        } catch (error) {
            window.alert(
                error || "Failed to deactivate administrator."
            );
        }
    };

    // Activate administrator
    const handleActivateAdmin = async (admin) => {

        const confirmed = window.confirm(
            `Are you sure you want to activate ${admin.full_name}?`
        );

        if (!confirmed) return;

        try {
            await dispatch(
                reactivateAdminAccount(admin.id)
            ).unwrap();

            setOpenDropdown(null);

            window.alert("Administrator activated successfully.");

        } catch (error) {
            window.alert(
                error || "Failed to activate administrator."
            );
        }
    };

    // Delete administrator
    const handleDeleteAdmin = async (admin) => {

        const confirmed = window.confirm(
            `Are you sure you want to permanently delete ${admin.full_name}? This action cannot be undone.`
        );

        if (!confirmed) return;

        try {
            await dispatch(
                deleteAdminAccount(admin.id)
            ).unwrap();

            setOpenDropdown(null);

            window.alert("Administrator deleted successfully.");

        } catch (error) {
            window.alert(
                error || "Failed to delete administrator."
            );
        }
    };

    // Administrator statistics
    const adminStatistics = [
        {
            title: "Total Admins",
            value: statistics?.admins?.total ?? 0,
            icon: Users
        },
        {
            title: "Active Admins",
            value: statistics?.admins?.active ?? 0,
            icon: UserCheck
        },
        {
            title: "Inactive Admins",
            value: statistics?.admins?.inactive ?? 0,
            icon: UserX
        },
        {
            title: "Super Admins",
            value: statistics?.admins?.super_admins ?? 0,
            icon: ShieldCheck
        }
    ];

    // Search administrators
    const filteredAdmins = admins.filter((admin) => {

        const search = searchTerm.toLowerCase().trim();

        return (
            admin.full_name?.toLowerCase().includes(search) ||
            admin.email?.toLowerCase().includes(search) ||
            admin.role?.toLowerCase().includes(search)
        );
    });

    return (
        <AdminLayout>

            <div className="admin-management-page">

                {/* PAGE HEADER */}
                <div className="management-header">

                    <div>
                        <h2>Admin Management</h2>

                        <p>
                            Manage administrator accounts and permissions.
                        </p>
                    </div>

                    <button
                        type="button"
                        className="add-admin-btn"
                        onClick={() => navigate("/admin/register")}
                    >
                        <Plus size={18} />
                        <span>Add New Admin</span>
                    </button>

                </div>

                {/* STATISTICS CARDS */}
                <section className="admin-management-stats">

                    {adminStatistics.map((item, index) => {

                        const Icon = item.icon;

                        return (
                            <div
                                className="management-stat-card"
                                key={index}
                            >

                                <div className="management-stat-icon">
                                    <Icon size={22} />
                                </div>

                                <div className="management-stat-info">

                                    <p>{item.title}</p>

                                    {statisticsLoading ? (
                                        <h3 className="admin-card-loading">
                                            ...
                                        </h3>
                                    ) : statisticsError ? (
                                        <h3 className="admin-card-error">
                                            !
                                        </h3>
                                    ) : (
                                        <h3>{item.value}</h3>
                                    )}

                                </div>

                            </div>
                        );
                    })}

                </section>

                {statisticsError && (
                    <p className="admin-error-message">
                        {statisticsError}
                    </p>
                )}

                {actionError && (
                    <p className="admin-error-message">
                        {actionError}
                    </p>
                )}

                {/* ADMINISTRATOR ACCOUNTS */}
                <section className="admin-accounts-section">

                    <div className="accounts-header">

                        <div>
                            <h3>Administrator Accounts</h3>

                            <p>
                                View and manage registered administrators.
                            </p>
                        </div>

                        {/* SEARCH */}
                        <div className="admin-search">

                            <Search size={18} />

                            <input
                                type="text"
                                placeholder="Search administrators..."
                                value={searchTerm}
                                onChange={(e) =>
                                    setSearchTerm(e.target.value)
                                }
                            />

                        </div>

                    </div>

                    {/* ADMINISTRATOR TABLE */}
                    <div className="admin-table-wrapper">

                        <table className="admin-management-table">

                            <thead>
                                <tr>
                                    <th>Administrator</th>
                                    <th>Email</th>
                                    <th>Role</th>
                                    <th>Status</th>
                                    <th>Actions</th>
                                </tr>
                            </thead>

                            <tbody>

                                {/* LOADING STATE */}
                                {loading && (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="admin-table-state"
                                        >
                                            <div className="admin-table-loading">
                                                <span className="admin-spinner"></span>

                                                <span>
                                                    Loading administrator accounts...
                                                </span>
                                            </div>
                                        </td>
                                    </tr>
                                )}

                                {/* ERROR STATE */}
                                {!loading && error && (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="admin-table-state admin-table-error"
                                        >
                                            {error}
                                        </td>
                                    </tr>
                                )}

                                {/* EMPTY STATE */}
                                {!loading && !error && filteredAdmins.length === 0 && (
                                    <tr>
                                        <td
                                            colSpan="5"
                                            className="admin-table-state"
                                        >
                                            {searchTerm
                                                ? "No administrators match your search."
                                                : "No administrator accounts found."}
                                        </td>
                                    </tr>
                                )}

                                {/* ADMINISTRATOR RECORDS */}
                                {!loading && !error && filteredAdmins.map((admin) => (

                                    <tr key={admin.id}>

                                        <td data-label="Administrator">
                                            <div className="admin-name">
                                                {admin.full_name}
                                            </div>
                                        </td>

                                        <td
                                            data-label="Email"
                                            className="admin-email"
                                        >
                                            {admin.email}
                                        </td>

                                        <td data-label="Role">
                                            <span className="admin-role">
                                                {admin.role === "super_admin"
                                                    ? "Super Admin"
                                                    : "Admin"}
                                            </span>
                                        </td>

                                        <td data-label="Status">
                                            <span
                                                className={`admin-status ${
                                                    admin.is_active
                                                        ? "active"
                                                        : "inactive"
                                                }`}
                                            >
                                                {admin.is_active
                                                    ? "Active"
                                                    : "Inactive"}
                                            </span>
                                        </td>

                                        {/* ACTIONS */}
                                        <td
                                            data-label="Actions"
                                            className="admin-action-cell"
                                        >

                                            <button
                                                type="button"
                                                className="admin-action-btn"
                                                title="More actions"
                                                aria-label={`Actions for ${admin.full_name}`}
                                                aria-expanded={openDropdown === admin.id}
                                                disabled={actionLoading}
                                                onClick={(e) =>
                                                    toggleDropdown(e, admin.id)
                                                }
                                            >
                                                <MoreVertical size={20} />
                                            </button>

                                            {/* THREE-DOT DROPDOWN */}
                                            {openDropdown === admin.id && (

                                                <div
                                                    className="admin-action-dropdown"
                                                    style={{
                                                        position: "fixed",
                                                        top: dropdownPosition.top,
                                                        left: dropdownPosition.left,
                                                        zIndex: 1000
                                                    }}
                                                >

                                                    {/* VIEW DETAILS */}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleViewAdmin(admin.id)
                                                        }
                                                    >
                                                        View Details
                                                    </button>

                                                    {/* EDIT ADMIN */}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleEditAdmin(admin.id)
                                                        }
                                                    >
                                                        Edit Admin
                                                    </button>

                                                    {/* CHANGE PASSWORD */}
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            handleChangePassword(admin.id)
                                                        }
                                                    >
                                                        <KeyRound size={15} />
                                                        Change Password
                                                    </button>

                                                    {/* ACTIVATE / DEACTIVATE */}
                                                    {admin.is_active ? (

                                                        <button
                                                            type="button"
                                                            className="deactivate-action"
                                                            disabled={actionLoading}
                                                            onClick={() =>
                                                                handleDeactivateAdmin(admin)
                                                            }
                                                        >
                                                            Deactivate Admin
                                                        </button>

                                                    ) : (

                                                        <button
                                                            type="button"
                                                            className="activate-action"
                                                            disabled={actionLoading}
                                                            onClick={() =>
                                                                handleActivateAdmin(admin)
                                                            }
                                                        >
                                                            Activate Admin
                                                        </button>

                                                    )}

                                                    {/* DELETE */}
                                                    <button
                                                        type="button"
                                                        className="delete-action"
                                                        disabled={actionLoading}
                                                        onClick={() =>
                                                            handleDeleteAdmin(admin)
                                                        }
                                                    >
                                                        Delete Admin
                                                    </button>

                                                </div>

                                            )}

                                        </td>

                                    </tr>

                                ))}

                            </tbody>

                        </table>

                    </div>

                </section>

            </div>

        </AdminLayout>
    );
}

export default AdminManagement;
