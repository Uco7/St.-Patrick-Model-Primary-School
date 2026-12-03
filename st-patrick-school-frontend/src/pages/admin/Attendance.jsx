import {
    useEffect,
    useLayoutEffect,
    useMemo,
    useRef,
    useState
} from "react";

import { createPortal } from "react-dom";
import { useDispatch, useSelector } from "react-redux";

import {
    CalendarDays,
    Users,
    UserCheck,
    UserX,
    Clock,
    ClipboardCheck,
    AlertCircle,
    CheckCircle,
    CheckCheck
} from "lucide-react";

import AdminLayout from "../../components/AdminLayout";

import {
    fetchClassAttendance,
    markOneStudentAttendance,
    updateStudentAttendanceStatus,
    clearAttendanceError,
    clearAttendanceMessage
} from "../../features/attendance/attendanceSlice";

import "../../styles/attendance.css";


function Attendance() {

    const dispatch = useDispatch();

    const {
        students,
        loading,
        saving,
        error
    } = useSelector((state) => state.attendance);

    const today = new Date().toLocaleDateString("en-CA");

    const [attendanceDate, setAttendanceDate] = useState(today);
    const [selectedClass, setSelectedClass] = useState("");

    const [errorMessage, setErrorMessage] = useState("");
    const [successMessage, setSuccessMessage] = useState("");

    // The save bar is drawn at the bottom of the screen, lined up
    // with the page content (so it never covers the sidebar).
    const pageRef = useRef(null);

    const [saveBarBox, setSaveBarBox] = useState({
        left: 0,
        width: 0
    });

    const classes = [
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


    // KEEP THE SAVE BAR ALIGNED WITH THE PAGE CONTENT

    useLayoutEffect(() => {

        const updateSaveBarBox = () => {

            if (!pageRef.current) {
                return;
            }

            const rect = pageRef.current.getBoundingClientRect();

            setSaveBarBox({
                left: rect.left,
                width: rect.width
            });

        };

        updateSaveBarBox();

        window.addEventListener("resize", updateSaveBarBox);

        let observer;

        if (typeof ResizeObserver !== "undefined") {

            observer = new ResizeObserver(updateSaveBarBox);

            if (pageRef.current) {
                observer.observe(pageRef.current);
            }

            observer.observe(document.body);
        }

        return () => {
            window.removeEventListener("resize", updateSaveBarBox);

            if (observer) {
                observer.disconnect();
            }
        };

    }, []);


    // LOAD CLASS ATTENDANCE

    useEffect(() => {

        if (!selectedClass || !attendanceDate) {
            return;
        }

        dispatch(
            fetchClassAttendance({
                class_name: selectedClass,
                attendance_date: attendanceDate
            })
        );

        setErrorMessage("");
        setSuccessMessage("");

    }, [dispatch, selectedClass, attendanceDate]);


    // FILTER STUDENTS

    const filteredStudents = useMemo(() => {
        return students;
    }, [students]);


    // ATTENDANCE SUMMARY

    const attendanceSummary = useMemo(() => {

        const present = filteredStudents.filter(
            (student) => student.status === "present"
        ).length;

        const absent = filteredStudents.filter(
            (student) => student.status === "absent"
        ).length;

        const late = filteredStudents.filter(
            (student) => student.status === "late"
        ).length;

        const total = filteredStudents.length;

        return {
            total,
            present,
            absent,
            late,
            unmarked: total - present - absent - late
        };

    }, [filteredStudents]);


    // CHANGE ONE STUDENT'S STATUS

    const handleAttendanceChange = (studentId, status) => {

        dispatch(
            updateStudentAttendanceStatus({
                student_id: studentId,
                status
            })
        );

        setErrorMessage("");
        setSuccessMessage("");

        dispatch(clearAttendanceError());
        dispatch(clearAttendanceMessage());
    };


    // BULK ATTENDANCE

    const handleBulkAttendance = (status) => {

        if (filteredStudents.length === 0) {
            setErrorMessage("There are no students in this class.");
            return;
        }

        filteredStudents.forEach((student) => {

            dispatch(
                updateStudentAttendanceStatus({
                    student_id: student.student_id,
                    status
                })
            );

        });

        setErrorMessage("");

        const statusLabel = {
            present: "Present",
            absent: "Absent",
            late: "Late"
        };

        setSuccessMessage(
            `All ${filteredStudents.length} students in ${selectedClass} have been marked ${statusLabel[status]}. You can still change individual records below.`
        );

    };


    // CHANGE CLASS

    const handleClassChange = (event) => {

        setSelectedClass(event.target.value);

        setErrorMessage("");
        setSuccessMessage("");

    };


    // CHANGE DATE

    const handleDateChange = (event) => {

        setAttendanceDate(event.target.value);

        setErrorMessage("");
        setSuccessMessage("");

    };


    // SAVE ATTENDANCE

    const handleSubmit = async (event) => {

        event.preventDefault();

        setErrorMessage("");
        setSuccessMessage("");

        if (!attendanceDate) {
            setErrorMessage("Please select an attendance date.");
            return;
        }

        if (attendanceDate > today) {
            setErrorMessage(
                "You cannot record attendance for a future date."
            );
            return;
        }

        if (!selectedClass) {
            setErrorMessage("Please select a class.");
            return;
        }

        if (filteredStudents.length === 0) {
            setErrorMessage(
                "There are no students available in the selected class."
            );
            return;
        }

        if (attendanceSummary.unmarked > 0) {
            setErrorMessage(
                `Please mark attendance for all students. ${attendanceSummary.unmarked} student(s) still need a status.`
            );
            return;
        }

        try {

            await Promise.all(

                filteredStudents.map((student) =>

                    dispatch(
                        markOneStudentAttendance({
                            student_id: student.student_id,
                            attendance_date: attendanceDate,
                            status: student.status
                        })
                    ).unwrap()

                )

            );

            setSuccessMessage(
                `Attendance for ${selectedClass} has been saved successfully.`
            );

            // Reload saved records from the database.

            await dispatch(
                fetchClassAttendance({
                    class_name: selectedClass,
                    attendance_date: attendanceDate
                })
            ).unwrap();

        } catch (error) {

            setErrorMessage(
                typeof error === "string"
                    ? error
                    : "Unable to save attendance. Please try again."
            );

        }

    };


    // The save bar is visible whenever a class's students are loaded
    const showSaveBar = Boolean(selectedClass) && !loading && !error;


    // SAVE BAR
    // Rendered straight into <body> with a fixed position, so it is
    // always visible and can't be hidden or broken by any parent
    // container (overflow, transforms, layout height, etc).

    const saveBar = showSaveBar
        ? createPortal(

            <div
                className="attendance-save-bar"
                style={{
                    left: saveBarBox.left,
                    width: saveBarBox.width || "100%"
                }}
            >

                <div className="attendance-submit-info">

                    <p>
                        {attendanceSummary.unmarked === 0
                            ? "All students have been marked."
                            : `${attendanceSummary.unmarked} student(s) still need attendance.`}
                    </p>

                    <small>
                        {attendanceSummary.present} Present ·{" "}
                        {attendanceSummary.absent} Absent ·{" "}
                        {attendanceSummary.late} Late
                    </small>

                </div>


                <button
                    type="submit"
                    form="attendance-form"
                    className="attendance-submit-button"
                    disabled={
                        saving ||
                        loading ||
                        filteredStudents.length === 0
                    }
                >

                    <ClipboardCheck size={18} />

                    {saving
                        ? "Saving Attendance..."
                        : "Save Attendance"}

                </button>

            </div>,

            document.body
        )
        : null;


    return (

        <AdminLayout>

            <div className="attendance-page" ref={pageRef}>

                {/* PAGE HEADER */}

                <div className="attendance-header">

                    <div>
                        <h2>Student Attendance</h2>

                        <p>
                            Record and manage daily student attendance.
                        </p>
                    </div>

                </div>


                <form
                    id="attendance-form"
                    className="attendance-card"
                    onSubmit={handleSubmit}
                >

                    {/* DATE AND CLASS SELECTION */}

                    <div className="attendance-filters">

                        <div className="attendance-form-group">

                            <label htmlFor="attendance_date">
                                <CalendarDays size={17} />
                                Attendance Date
                            </label>

                            <input
                                type="date"
                                id="attendance_date"
                                max={today}
                                value={attendanceDate}
                                onChange={handleDateChange}
                            />

                        </div>


                        <div className="attendance-form-group">

                            <label htmlFor="class_name">
                                <Users size={17} />
                                Select Class
                            </label>

                            <select
                                id="class_name"
                                value={selectedClass}
                                onChange={handleClassChange}
                            >

                                <option value="">
                                    Select a class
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


                    {/* ATTENDANCE SECTION */}

                    {selectedClass && (

                        <div className="attendance-student-section">

                            {/* SECTION HEADING */}

                            <div className="attendance-section-heading">

                                <div>
                                    <h3>{selectedClass} Students</h3>

                                    <p>
                                        Mark attendance individually or use bulk marking.
                                    </p>
                                </div>

                                <span className="attendance-total-badge">
                                    {attendanceSummary.total} Students
                                </span>

                            </div>


                            {/* LOADING */}

                            {loading && (

                                <div className="attendance-empty">
                                    Loading students and attendance...
                                </div>

                            )}


                            {/* ERROR */}

                            {(error || errorMessage) && (

                                <div className="attendance-message error-message">
                                    <AlertCircle size={19} />

                                    <p>
                                        {errorMessage || error}
                                    </p>
                                </div>

                            )}


                            {!loading && !error && (

                                <>

                                    {/* ATTENDANCE STATISTICS */}

                                    <div className="attendance-summary">

                                        <div className="attendance-summary-card">

                                            <div className="summary-icon total-icon">
                                                <Users size={20} />
                                            </div>

                                            <div>
                                                <p>Total Students</p>
                                                <h3>{attendanceSummary.total}</h3>
                                            </div>

                                        </div>


                                        <div className="attendance-summary-card">

                                            <div className="summary-icon present-icon">
                                                <UserCheck size={20} />
                                            </div>

                                            <div>
                                                <p>Present</p>
                                                <h3>{attendanceSummary.present}</h3>
                                            </div>

                                        </div>


                                        <div className="attendance-summary-card">

                                            <div className="summary-icon absent-icon">
                                                <UserX size={20} />
                                            </div>

                                            <div>
                                                <p>Absent</p>
                                                <h3>{attendanceSummary.absent}</h3>
                                            </div>

                                        </div>


                                        <div className="attendance-summary-card">

                                            <div className="summary-icon late-icon">
                                                <Clock size={20} />
                                            </div>

                                            <div>
                                                <p>Late</p>
                                                <h3>{attendanceSummary.late}</h3>
                                            </div>

                                        </div>


                                        <div className="attendance-summary-card">

                                            <div className="summary-icon unmarked-icon">
                                                <ClipboardCheck size={20} />
                                            </div>

                                            <div>
                                                <p>Not Marked</p>
                                                <h3>{attendanceSummary.unmarked}</h3>
                                            </div>

                                        </div>

                                    </div>


                                    {/* BULK ATTENDANCE */}

                                    <div className="attendance-bulk-section">

                                        <div className="attendance-bulk-heading">

                                            <div className="attendance-bulk-icon">
                                                <CheckCheck size={21} />
                                            </div>

                                            <div>
                                                <h3>Bulk Attendance Marking</h3>

                                                <p>
                                                    Apply one attendance status to all students in {selectedClass}.
                                                </p>
                                            </div>

                                        </div>


                                        <div className="attendance-bulk-actions">

                                            <button
                                                type="button"
                                                className="bulk-present-btn"
                                                disabled={
                                                    filteredStudents.length === 0 ||
                                                    saving
                                                }
                                                onClick={() =>
                                                    handleBulkAttendance("present")
                                                }
                                            >
                                                <UserCheck size={18} />
                                                Mark All Present
                                            </button>


                                            <button
                                                type="button"
                                                className="bulk-absent-btn"
                                                disabled={
                                                    filteredStudents.length === 0 ||
                                                    saving
                                                }
                                                onClick={() =>
                                                    handleBulkAttendance("absent")
                                                }
                                            >
                                                <UserX size={18} />
                                                Mark All Absent
                                            </button>


                                            <button
                                                type="button"
                                                className="bulk-late-btn"
                                                disabled={
                                                    filteredStudents.length === 0 ||
                                                    saving
                                                }
                                                onClick={() =>
                                                    handleBulkAttendance("late")
                                                }
                                            >
                                                <Clock size={18} />
                                                Mark All Late
                                            </button>

                                        </div>


                                        <p className="attendance-bulk-note">
                                            Bulk marking applies to every student in
                                            the selected class. You can still adjust
                                            individual students afterwards.
                                        </p>

                                    </div>


                                    {/* STUDENT LIST HEADING */}

                                    <div className="attendance-list-heading">
                                        <span>Student Details</span>
                                        <span>Attendance Status</span>
                                    </div>


                                    {/* STUDENT LIST */}

                                    <div className="attendance-student-list">

                                        {filteredStudents.map((student, index) => (

                                            <div
                                                className="attendance-student-row"
                                                key={student.student_id}
                                            >

                                                <div className="attendance-student-info">

                                                    <div className="student-number">
                                                        {index + 1}
                                                    </div>

                                                    <div>
                                                        <h4>{student.full_name}</h4>

                                                        <p>
                                                            {student.admission_number}
                                                        </p>
                                                    </div>

                                                </div>


                                                <div className="attendance-status-options">

                                                    <select
                                                        value={
                                                            student.status === "not marked"
                                                                ? ""
                                                                : student.status
                                                        }
                                                        disabled={saving}
                                                        onChange={(event) =>
                                                            handleAttendanceChange(
                                                                student.student_id,
                                                                event.target.value
                                                            )
                                                        }
                                                        className={
                                                            ["present", "absent", "late"].includes(student.status)
                                                                ? `status-${student.status}`
                                                                : ""
                                                        }
                                                        aria-label={`Attendance status for ${student.full_name}`}
                                                    >

                                                        <option value="">
                                                            Select status
                                                        </option>

                                                        <option value="present">
                                                            Present
                                                        </option>

                                                        <option value="absent">
                                                            Absent
                                                        </option>

                                                        <option value="late">
                                                            Late
                                                        </option>

                                                    </select>

                                                </div>

                                            </div>

                                        ))}


                                        {filteredStudents.length === 0 && (

                                            <p className="attendance-empty">
                                                No students found in this class.
                                            </p>

                                        )}

                                    </div>


                                    {/* SUCCESS MESSAGE */}

                                    {successMessage && (

                                        <div className="attendance-message success-message">

                                            <CheckCircle size={19} />

                                            <p>{successMessage}</p>

                                        </div>

                                    )}


                                    {/* Space so the fixed save bar never covers the last student */}

                                    <div className="attendance-save-spacer" />

                                </>

                            )}

                        </div>

                    )}

                </form>

            </div>

            {/* ALWAYS-VISIBLE SAVE BAR (rendered into <body>) */}

            {saveBar}

        </AdminLayout>

    );

}

export default Attendance;