import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch, useSelector } from "react-redux";
import {
    Search,
    Users,
    UserRound,
    GraduationCap,
    Eye
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";
import { getAssignedClasses } from "../../services/teacher/teacherService";
import { fetchMyStudentsThunk }  from "../../features/teachers/teacherPortalSlice";

const genderOf = (student) => String(student.gender || "").toLowerCase();

function MyClass() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const teacher = useSelector((state) => state.teacherPortal.teacher);
    const students = useSelector((state) => state.teacherPortal.students);
    const studentsStatus = useSelector(
        (state) => state.teacherPortal.studentsStatus
    );
    const studentsError = useSelector(
        (state) => state.teacherPortal.studentsError
    );

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedClass, setSelectedClass] = useState("All");

    const assignedClasses = useMemo(() => getAssignedClasses(teacher), [teacher]);

    useEffect(() => {
        if (assignedClasses.length > 0) {
            dispatch(fetchMyStudentsThunk());
        }
    }, [dispatch, assignedClasses.length]);

    const loading =
        studentsStatus === "loading" ||
        (studentsStatus === "idle" && assignedClasses.length > 0);

    // class_id -> class_name, in case a student row has no class_name.
    const classNames = useMemo(
        () =>
            new Map(
                assignedClasses.map((item) => [item.class_id, item.class_name])
            ),
        [assignedClasses]
    );

    const getClassName = (student) =>
        student.class_name || classNames.get(student.class_id) || "-";

    const filteredStudents = students.filter((student) => {
        const term = searchTerm.trim().toLowerCase();

        const matchesSearch =
            !term ||
            String(student.full_name || "").toLowerCase().includes(term) ||
            String(student.admission_number || "").toLowerCase().includes(term);

        const matchesClass =
            selectedClass === "All" ||
            String(student.class_id) === selectedClass;

        return matchesSearch && matchesClass;
    });

    const maleStudents = students.filter((s) => genderOf(s) === "male").length;
    const femaleStudents = students.filter((s) => genderOf(s) === "female").length;

    const show = (value) => (loading ? "..." : value);

    return (
        <TeacherLayout>
            <div className="teacher-page">

                <div className="teacher-page-heading">
                    <div>
                        <h2>My Class</h2>
                        <p>View and manage students assigned to your classes.</p>
                    </div>
                </div>

                {studentsError && (
                    <div className="teacher-message error" role="alert">
                        {studentsError}{" "}
                        <button
                            className="teacher-view-btn"
                            onClick={() => dispatch(fetchMyStudentsThunk())}
                        >
                            Try again
                        </button>
                    </div>
                )}

                <div className="teacher-stats-grid">
                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon green"><Users size={23} /></div>
                        <div><p>Total Students</p><h3>{show(students.length)}</h3></div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon blue"><UserRound size={23} /></div>
                        <div><p>Male Students</p><h3>{show(maleStudents)}</h3></div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon orange"><UserRound size={23} /></div>
                        <div><p>Female Students</p><h3>{show(femaleStudents)}</h3></div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon purple"><GraduationCap size={23} /></div>
                        <div><p>Assigned Classes</p><h3>{assignedClasses.length}</h3></div>
                    </div>
                </div>

                <div className="teacher-panel">

                    <div className="teacher-panel-header">
                        <div>
                            <h3>My Students</h3>
                            <p>List of students in your assigned classes.</p>
                        </div>

                        <span className="teacher-count-badge">
                            {filteredStudents.length} Students
                        </span>
                    </div>

                    <div className="teacher-table-controls">
                        <div className="teacher-search-box">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search by name or admission number..."
                                value={searchTerm}
                                onChange={(event) => setSearchTerm(event.target.value)}
                            />
                        </div>

                        <select
                            value={selectedClass}
                            onChange={(event) => setSelectedClass(event.target.value)}
                        >
                            <option value="All">All Classes</option>
                            {assignedClasses.map((item) => (
                                <option key={item.class_id} value={String(item.class_id)}>
                                    {item.class_name}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="teacher-table-wrapper">
                        <table className="teacher-table">
                            <thead>
                                <tr>
                                    <th>S/N</th>
                                    <th>Admission Number</th>
                                    <th>Student Name</th>
                                    <th>Gender</th>
                                    <th>Class</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading ? (
                                    <tr>
                                        <td colSpan="6" className="teacher-empty-state">
                                            Loading students...
                                        </td>
                                    </tr>
                                ) : filteredStudents.length > 0 ? (
                                    filteredStudents.map((student, index) => {
                                        const studentId = student.student_id ?? student.id;

                                        return (
                                            <tr key={studentId}>
                                                <td>{index + 1}</td>
                                                <td>{student.admission_number}</td>
                                                <td>{student.full_name}</td>
                                                <td style={{ textTransform: "capitalize" }}>
                                                    {student.gender || "-"}
                                                </td>
                                                <td>{getClassName(student)}</td>
                                                <td>
                                                    <button
                                                        className="teacher-view-btn"
                                                        onClick={() =>
                                                            navigate(`/teacher/my-class/${student.student_id}`)
                                                        }
                                                    >
                                                        <Eye size={16} />
                                                        View
                                                    </button>
                                                </td>
                                            </tr>
                                        );
                                    })
                                ) : (
                                    <tr>
                                        <td colSpan="6" className="teacher-empty-state">
                                            No students found.
                                        </td>
                                    </tr>
                                )}
                            </tbody>
                        </table>
                    </div>

                </div>

            </div>
        </TeacherLayout>
    );
}

export default MyClass;