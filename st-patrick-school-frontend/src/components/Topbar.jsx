
import { Bell, UserCircle, Menu, X } from "lucide-react";
import { useSelector } from "react-redux";

function Topbar({ onMenuClick, sidebarOpen }) {
    const admin=useSelector(
        (state)=>state.auth.user
    )
    console.log("admin",admin)
    return (
        <header className="admin-topbar">

            <div className="topbar-left">

                <button
                    className="menu-toggle"
                    onClick={onMenuClick}
                    aria-label={sidebarOpen ? "Close sidebar" : "Open sidebar"}
                >
                    {sidebarOpen ? (
                        <X size={24} />
                    ) : (
                        <Menu size={24} />
                    )}
                </button>

                <div className="topbar-welcome">
                    <h2>Welcome Back!</h2>
                    <p>Here's what's happening at your school today.</p>
                </div>

            </div>

            <div className="topbar-actions">

                <button className="notification-btn">
                    <Bell size={21} />
                </button>

                <div className="admin-profile">
                    <UserCircle size={36} />

                    <div>
                        <h4>{admin?.full_name || "Administrator"}</h4>
                         <p>{admin?.role || "School Admin"}</p>
                    </div>
                </div>

            </div>

        </header>
    );
}

export default Topbar;
