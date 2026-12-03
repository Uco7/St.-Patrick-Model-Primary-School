
import {
    LayoutDashboard,
    Users,
    GraduationCap,
    ClipboardCheck,
    BookOpen,
    Settings,
    CalendarCheck,
    LogOut
} from "lucide-react";
import { useDispatch } from "react-redux";
import { useNavigate } from "react-router-dom";
import { logout } from "../features/auth/authSlice";
import { logoutAdmin } from "../services/admin/adminService";
import { useState } from "react";
const SideBar = ({ isOpen }) => {
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    const dispatch = useDispatch();
const navigate = useNavigate();
 
const handleLogout = async () => {
    if (isLoggingOut) return;

    setIsLoggingOut(true);

    try {
        await new Promise((resolve) => setTimeout(resolve, 1500));

        await logoutAdmin();

    } catch (error) {
        console.error("Backend logout failed:", error);

    } finally {
        dispatch(logout());
        navigate("/admin/login", { replace: true });
    }
};

    return (
<aside className={`admin-sidebar ${isOpen ? "open" : ""}`}>        
            {/* School identity */}
            <div className="sidebar-brand">
                <GraduationCap size={32} />

                <div>
                    <h2>St. Patrick</h2>
                    <p>Model Primary School</p>
                </div>
            </div>

            {/* Navigation links */}
            <nav className="sidebar-navigation">

                <a 
                   onClick={() =>
                                navigate("/admin/dashboard")
                            }
                 className="active">
                    <LayoutDashboard size={20} />
                    <span>Dashboard</span>
                </a>

                <a 
                       onClick={() =>
                                navigate("/admin/students")
                            }
                
                >
                    <Users size={20} />
                    <span>Students Management</span>
                </a>

                <a 
                    onClick={() =>
                                navigate("/admin/teachers")
                            } >
                
               
                    <GraduationCap size={20} />
                    <span>Teacher Management</span>
                </a>
                <a onClick={() =>
                                navigate("/admin/management")
                            } >
                    <GraduationCap size={20} />
                    <span>Admin Management</span>
                </a>
                <a  onClick={() =>
                                navigate("/admin/attendance")
                            } 
                            className="sidebar-link">
                    <CalendarCheck size={20} />
                    <span>Attendance</span>
                </a>

                

                <a 
                  onClick={() =>
                  navigate("/admin/manage/students/results")
                     } 

                >
                    <BookOpen size={20} />
                    <span>Results</span>
                </a>
                <a 
                  onClick={() =>
                  navigate("/admin/result-review")
                     } 

                >
                    <BookOpen size={20} />
                    <span>Review Results</span>
                </a>
                <a 
                  onClick={() =>
                  navigate("/admin/view-published/result")
                     } 

                >
                    <BookOpen size={20} />
                    <span>Published Results</span>
                </a>

            </nav>

            {/* Bottom navigation */}
            <div className="sidebar-bottom">

                <a href="#">
                    <Settings size={20} />
                    <span>Settings</span>
                </a>

                    <button
                    className="sidebar-logout"
                    onClick={handleLogout}
                    disabled={isLoggingOut}
                >
                    <LogOut size={20} />
                    <span>{isLoggingOut ? "Logging out..." : "Logout"}</span>
                </button>

            </div>

        </aside>
    );
};

export default SideBar;
