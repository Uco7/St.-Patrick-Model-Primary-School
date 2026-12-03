
import { useState } from "react";

import SideBar from "./SideBar";
import Topbar from "./Topbar";

function AdminLayout({ children }) {

    const [sidebarOpen, setSidebarOpen] = useState(false);

    return (
        <div className="admin-layout">

            <SideBar isOpen={sidebarOpen} />

            {sidebarOpen && (
                <button
                    className="sidebar-overlay"
                    onClick={() => setSidebarOpen(false)}
                    aria-label="Close sidebar"
                />
            )}

            <main className="admin-main">

                <Topbar
                    onMenuClick={() => setSidebarOpen(!sidebarOpen)}
                    sidebarOpen={sidebarOpen}
                />

                {children}

            </main>

        </div>
    );
}

export default AdminLayout;