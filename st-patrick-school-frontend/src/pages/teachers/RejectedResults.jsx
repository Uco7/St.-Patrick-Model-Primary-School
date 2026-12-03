import { useEffect, useMemo, useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate } from "react-router-dom";
import {
    AlertCircle,
    FileText,
    Search,
    Eye,
    Pencil,
    RefreshCw
} from "lucide-react";

import TeacherLayout from "../../components/TeacherLayout";

import {
    formatDate,
    getApiMessage,
    getPeriodLabel,
    getSubmissionId,
    submitResults
} from "../../services/teacher/teacherService";

import { fetchMySubmissionsThunk } from "../../features/teachers/teacherPortalSlice";

import "../../styles/teacherPortalExtras.css";

const getReason = (item) =>
    item.admin_comment ||
    item.rejection_reason ||
    item.admin_feedback ||
    "No reason was provided.";

function RejectedResults() {
    const navigate = useNavigate();
    const dispatch = useDispatch();

    const submissions = useSelector(
        (state) => state.teacherPortal.submissions
    );
    const status = useSelector(
        (state) => state.teacherPortal.submissionsStatus
    );
    const loadError = useSelector(
        (state) => state.teacherPortal.submissionsError
    );

    const [searchTerm, setSearchTerm] = useState("");
    const [selectedClass, setSelectedClass] = useState("All");
    const [selectedId, setSelectedId] = useState(null);
    const [resubmitting, setResubmitting] = useState(false);
    const [message, setMessage] = useState(null);

    useEffect(() => {
        dispatch(fetchMySubmissionsThunk({ force: true }));
    }, [dispatch]);

    const rejectedResults = useMemo(
        () => submissions.filter((item) => item.status === "rejected"),
        [submissions]
    );

    const classNames = useMemo(
        () => [...new Set(rejectedResults.map((item) => item.class_name))],
        [rejectedResults]
    );

    const filteredResults = useMemo(() => {
        const term = searchTerm.trim().toLowerCase();

        return rejectedResults.filter((result) => {
            const matchesSearch =
                !term ||
                (result.subject_name || "").toLowerCase().includes(term) ||
                (result.class_name || "").toLowerCase().includes(term);

            const matchesClass =
                selectedClass === "All" || result.class_name === selectedClass;

            return matchesSearch && matchesClass;
        });
    }, [rejectedResults, searchTerm, selectedClass]);

    // Derived, so it disappears once the submission is no longer rejected.
    const selectedResult =
        rejectedResults.find(
            (item) => String(getSubmissionId(item)) === String(selectedId)
        ) || null;

    const loading = status === "loading" || status === "idle";

    const handleResubmit = async (item) => {
        const confirmed = window.confirm(
            "Have you corrected the rejected results and want to resubmit them?"
        );

        if (!confirmed) return;

        setResubmitting(true);
        setMessage(null);

        try {
            await submitResults({
                class_subject_id: item.class_subject_id,
                academic_period_id: item.academic_period_id
            });

            setMessage({
                type: "success",
                text: `${item.subject_name} results resubmitted for review.`
            });
            setSelectedId(null);
            dispatch(fetchMySubmissionsThunk({ force: true }));
        } catch (error) {
            setMessage({
                type: "error",
                text: getApiMessage(error, "Could not resubmit the results.")
            });
        } finally {
            setResubmitting(false);
        }
    };

    return (
        <TeacherLayout>
            <div className="teacher-page">

                <div className="teacher-page-heading">
                    <div>
                        <h2>Rejected Results</h2>
                        <p>Review rejected submissions and make the necessary corrections.</p>
                    </div>
                </div>

                {(message || loadError) && (
                    <div
                        className={`teacher-message ${message?.type || "error"}`}
                        role={message?.type === "success" ? "status" : "alert"}
                    >
                        {message?.text || loadError}
                    </div>
                )}

                {/* Summary */}
                <div className="teacher-stats-grid">

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon orange">
                            <AlertCircle size={23} />
                        </div>
                        <div>
                            <p>Rejected Records</p>
                            <h3>{rejectedResults.length}</h3>
                        </div>
                    </div>

                    <div className="teacher-stat-card">
                        <div className="teacher-stat-icon blue">
                            <FileText size={23} />
                        </div>
                        <div>
                            <p>Classes Affected</p>
                            <h3>{classNames.length}</h3>
                        </div>
                    </div>

                </div>

                {/* Rejected Records */}
                <div className="teacher-panel">

                    <div className="teacher-panel-header">
                        <div>
                            <h3>Rejected Submissions</h3>
                            <p>Check the administrator's feedback for each submission.</p>
                        </div>
                    </div>

                    <div className="teacher-table-controls">

                        <div className="teacher-search-box">
                            <Search size={18} />
                            <input
                                type="text"
                                placeholder="Search class or subject..."
                                value={searchTerm}
                                onChange={(event) =>
                                    setSearchTerm(event.target.value)
                                }
                            />
                        </div>

                        <select
                            value={selectedClass}
                            onChange={(event) =>
                                setSelectedClass(event.target.value)
                            }
                        >
                            <option value="All">All Classes</option>
                            {classNames.map((name) => (
                                <option key={name} value={name}>
                                    {name}
                                </option>
                            ))}
                        </select>

                    </div>

                    <div className="teacher-table-wrapper">
                        <table className="teacher-table">
                            <thead>
                                <tr>
                                    <th>S/N</th>
                                    <th>Class</th>
                                    <th>Subject</th>
                                    <th>Academic Period</th>
                                    <th>Students</th>
                                    <th>Rejected Date</th>
                                    <th>Action</th>
                                </tr>
                            </thead>

                            <tbody>
                                {loading && rejectedResults.length === 0 && (
                                    <tr>
                                        <td colSpan="7" className="teacher-empty-state">
                                            Loading rejected results...
                                        </td>
                                    </tr>
                                )}

                                {!loading && filteredResults.length === 0 && (
                                    <tr>
                                        <td colSpan="7" className="teacher-empty-state">
                                            No rejected results found.
                                        </td>
                                    </tr>
                                )}

                                {filteredResults.map((result, index) => (
                                    <tr key={getSubmissionId(result)}>
                                        <td>{index + 1}</td>
                                        <td>{result.class_name}</td>
                                        <td>{result.subject_name}</td>
                                        <td>{getPeriodLabel(result) || "-"}</td>
                                        <td>
                                            {result.total_students ??
                                                result.results_count ??
                                                "-"}
                                        </td>
                                        <td>
                                            {formatDate(
                                                result.reviewed_at ||
                                                    result.updated_at ||
                                                    result.submitted_at
                                            )}
                                        </td>
                                        <td>
                                            <button
                                                className="teacher-view-btn"
                                                onClick={() =>
                                                    setSelectedId(getSubmissionId(result))
                                                }
                                            >
                                                <Eye size={15} />
                                                Review
                                            </button>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                </div>

                {/* Review Details */}
                {selectedResult && (
                    <div className="teacher-panel teacher-rejection-details">

                        <div className="teacher-panel-header">
                            <div>
                                <h3>Rejection Details</h3>
                                <p>
                                    {selectedResult.class_name} - {selectedResult.subject_name}
                                </p>
                            </div>

                            <button
                                className="teacher-close-btn"
                                onClick={() => setSelectedId(null)}
                            >
                                Close
                            </button>
                        </div>

                        <div className="teacher-rejection-warning">
                            <AlertCircle size={20} />
                            <div>
                                <strong>Administrator's Feedback</strong>
                                <p>{getReason(selectedResult)}</p>
                            </div>
                        </div>

                        <div className="teacher-rejection-info">
                            <p><strong>Class:</strong> {selectedResult.class_name}</p>
                            <p><strong>Subject:</strong> {selectedResult.subject_name}</p>
                            <p>
                                <strong>Academic Period:</strong>{" "}
                                {getPeriodLabel(selectedResult) || "-"}
                            </p>
                        </div>

                        <div className="teacher-rejection-actions">
                            <button
                                className="teacher-edit-result-btn"
                                onClick={() =>
                                    navigate(
                                        `/teacher/rejected-results/${getSubmissionId(selectedResult)}/correct`
                                    )
                                }
                            >
                                <Pencil size={16} />
                                Correct Results
                            </button>

                            <button
                                className="teacher-resubmit-btn"
                                disabled={resubmitting}
                                onClick={() => handleResubmit(selectedResult)}
                            >
                                <RefreshCw size={16} />
                                {resubmitting ? "Resubmitting..." : "Resubmit Results"}
                            </button>
                        </div>

                    </div>
                )}

            </div>
        </TeacherLayout>
    );
}

export default RejectedResults;