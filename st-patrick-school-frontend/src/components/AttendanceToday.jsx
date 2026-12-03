
function AttendanceToday({ present, absent, notMarked }) {
    return (
        <section className="dashboard-panel">

            <div className="panel-heading">
                <h3>Today's Attendance</h3>
                <p>Student attendance summary</p>
            </div>

            <div className="attendance-summary">

                <div className="attendance-item">
                    <span>Present</span>
                    <h2>{present}</h2>
                </div>

                <div className="attendance-item">
                    <span>Absent</span>
                    <h2>{absent}</h2>
                </div>

                <div className="attendance-item">
                    <span>Not Marked</span>
                    <h2>{notMarked}</h2>
                </div>

            </div>

        </section>
    );
}

export default AttendanceToday;
