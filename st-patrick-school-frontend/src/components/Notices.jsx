
import { Bell } from "lucide-react";

function Notices({ notices = [] }) {
    return (
        <section className="dashboard-panel">

            <div className="panel-heading">
                <h3>School Notices</h3>
                <p>Important announcements</p>
            </div>

            <div className="notices-list">

                {notices.length === 0 ? (
                    <p className="empty-notices">
                        No new announcements.
                    </p>
                ) : (
                    notices.map((notice) => (
                        <div className="notice-item" key={notice.id}>
                            <Bell size={18} />

                            <div>
                                <h4>{notice.title}</h4>
                                <p>{notice.message}</p>
                            </div>
                        </div>
                    ))
                )}

            </div>

        </section>
    );
}

export default Notices;
