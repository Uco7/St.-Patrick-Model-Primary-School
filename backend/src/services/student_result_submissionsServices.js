import createError from "http-errors";

import {
    approveStudentResultSubmission,
    getClassResultsData,
    getStudentResultsForReview,
    getSubmittedStudentResultSubmissions,
    getTeacherRejectedSubmissions,
    getTeacherSubmissionById,
    getTeacherSubmissions,
    getTeacherSubmissionsByStatus,
    publishApprovedSubmissionsByIds,
    publishStudentResultSubmission,
    rejectStudentResultSubmission
} from "../models/student_result_submissionsModel.js";
import {
    publishStudentResultsForStudent,
    saveStudentReportCardDecision
} from "../models/student_result_publicationsModel.js";

import {
    withStudentResultTransaction
} from "../models/student_resultsModel.js";


const requireId = (value, label) => {
    const number = Number(value);

    if (
        value === undefined ||
        value === null ||
        value === "" ||
        !Number.isInteger(number) ||
        number < 1
    ) {
        throw createError(400, `A valid ${label} is required`);
    }

    return number;
};

const cleanComment = (comment) =>
    typeof comment === "string" && comment.trim() ? comment.trim() : null;


/*
 * Returns every non-draft submission (teacher and admin-uploaded,
 * in every status) so the Result Review page can show the full picture.
 */
export const getSubmittedStudentResultSubmissions_handuller = async (view = "review") => {
    return getSubmittedStudentResultSubmissions(view);
};


export const getStudentResultsForReview_handuller = async (submission_id, view = "review") => {
    const submissionId = requireId(submission_id, "submission ID");
    const selectedView = view === "published" ? "published" : "review";

    const results = await getStudentResultsForReview(submissionId, selectedView);

    if (results.length === 0) {
        throw createError(404, "Submission not found");
    }

    return results;
};


// admin_comment is optional when approving.
export const approveStudentResultSubmission_handuller = async (
    submission_id,
    admin_id,
    admin_comment
) => {
    const submissionId = requireId(submission_id, "submission ID");

    const submission = await approveStudentResultSubmission({
        submission_id: submissionId,
        admin_id,
        admin_comment: cleanComment(admin_comment)
    });

    if (!submission) {
        throw createError(
            400,
            "Submission not found or it has already been reviewed"
        );
    }

    return submission;
};


// admin_comment is required when rejecting.
export const rejectStudentResultSubmission_handuller = async (
    submission_id,
    admin_id,
    admin_comment
) => {
    const submissionId = requireId(submission_id, "submission ID");
    const comment = cleanComment(admin_comment);

    if (!comment) {
        throw createError(400, "Please provide a reason for rejection");
    }

    const submission = await rejectStudentResultSubmission({
        submission_id: submissionId,
        admin_id,
        admin_comment: comment
    });

    if (!submission) {
        throw createError(
            400,
            "Submission not found or it has already been reviewed"
        );
    }

    return submission;
};


export const getTeacherRejectedSubmissions_handuller = async (teacher_id) => {
    const teacherId = requireId(teacher_id, "teacher ID");

    return getTeacherRejectedSubmissions(teacherId);
};


// Works for teacher and admin-uploaded submissions. admin_comment is optional.
export const publishStudentResultSubmission_handuller = async (
    submission_id,
    admin_id,
    admin_comment
) => {
    const submissionId = requireId(submission_id, "submission ID");

    const submission = await publishStudentResultSubmission({
        submission_id: submissionId,
        admin_id,
        admin_comment: cleanComment(admin_comment)
    });

    if (!submission) {
        throw createError(
            400,
            "This submission could not be published. It must be awaiting review or approved, and every student in the class must have a result."
        );
    }

    return submission;
};


const positiveInt = (value, label) => {
    const number = Number(value);

    if (
        value === undefined ||
        value === null ||
        value === "" ||
        !Number.isInteger(number) ||
        number < 1
    ) {
        throw createError(400, `${label} must be a valid positive integer`);
    }

    return number;
};


const STATUS_RANK = {
    draft: 0,
    rejected: 1,
    submitted: 2,
    approved: 3,
    published: 4
};


/*
 * A class can have more than one class_subjects row for the same subject
 * (for example after a teacher reassignment). Keep one row per subject:
 * a finished submission wins, then the active assignment.
 */
const pickSubjectRows = (rows) => {
    const score = (row) =>
        (["approved", "published"].includes(row.status) ? 10 : 0) +
        (row.is_active ? 5 : 0) +
        (row.status ? STATUS_RANK[row.status] : 0);

    const chosen = new Map();

    for (const row of rows) {
        const current = chosen.get(row.subject_id);

        if (!current || score(row) > score(current)) {
            chosen.set(row.subject_id, row);
        }
    }

    return [...chosen.values()].sort((a, b) =>
        a.subject_name.localeCompare(b.subject_name)
    );
};


const blockerReason = (subject) => {
    switch (subject.status) {
        case "not_started":
            return "no results uploaded";
        case "draft":
            return "teacher has not submitted";
        case "submitted":
            return "awaiting approval";
        case "rejected":
            return "rejected, waiting for teacher correction";
        default:
            return `incomplete (${subject.results_count}/${subject.total_students} students)`;
    }
};


const buildClassSummary = ({
    schoolClass,
    period,
    students,
    subjectRows,
    scoreRows
}) => {
    const subjects = pickSubjectRows(subjectRows).map((row) => ({
        class_subject_id: row.class_subject_id,
        subject_id: row.subject_id,
        subject_name: row.subject_name,
        submission_id: row.submission_id,
        status: row.status || "not_started",
        source: !row.submission_id
            ? null
            : row.uploaded_by_admin_id
                ? "admin"
                : "teacher",
        teacher_name: row.teacher_name || null,
        teacher_id: row.teacher_id ?? null,
        class_subject_teacher_id: row.class_subject_teacher_id ?? null,
        admin_comment: row.admin_comment || null,
        results_count: row.results_count,
        total_students: students.length,
        is_complete:
            students.length > 0 && row.results_count >= students.length
    }));

    // Score lookups -----------------------------------------------------
    // Each score row is one real student_results record. It is matched to a
    // subject by its class_subject_id so the result_id reaches the frontend.

    const resultByClassSubject = new Map();
    const resultsBySubject = new Map();

    for (const row of scoreRows) {
        const detail = {
            result_id: row.result_id,
            class_subject_id: row.class_subject_id,
            admin_uploaded:
                row.result_uploaded_by_admin_id !== null &&
                row.result_uploaded_by_admin_id !== undefined,
            ca_score: Number(row.ca_score),
            exam_score: Number(row.exam_score),
            total_score: Number(row.total_score)
        };

        resultByClassSubject.set(
            `${row.student_id}:${row.class_subject_id}`,
            detail
        );

        const subjectKey = `${row.student_id}:${row.subject_id}`;

        if (!resultsBySubject.has(subjectKey)) {
            resultsBySubject.set(subjectKey, []);
        }

        resultsBySubject.get(subjectKey).push(detail);
    }

    // Exact class_subject match first. Fallback (only when the class has a
    // second class_subjects row for the same subject, e.g. after a teacher
    // reassignment): average those rows like the old query did. A fallback
    // has no result_id, so saving it creates a record under the selected
    // assignment instead of editing the wrong one.
    const findDetail = (studentId, subject) => {
        const exact = resultByClassSubject.get(
            `${studentId}:${subject.class_subject_id}`
        );

        if (exact) return exact;

        const others = resultsBySubject.get(
            `${studentId}:${subject.subject_id}`
        );

        if (!others || others.length === 0) return null;

        const average = (field) =>
            others.reduce((sum, item) => sum + item[field], 0) /
            others.length;

        return {
            result_id: null,
            admin_uploaded: false,
            class_subject_id: subject.class_subject_id,
            ca_score: average("ca_score"),
            exam_score: average("exam_score"),
            total_score: average("total_score")
        };
    };

    // Final calculations ------------------------------------------------

    const studentRows = students.map((student) => {
        const scores = {};
        const score_details = {};
        let total = 0;
        let completed = 0;

        for (const subject of subjects) {
            const detail = findDetail(student.student_id, subject);

            if (!detail) {
                scores[subject.subject_id] = null;
                score_details[subject.subject_id] = null;
            } else {
                scores[subject.subject_id] = detail.total_score;
                score_details[subject.subject_id] = detail;
                total += detail.total_score;
                completed += 1;
            }
        }

        const isComplete =
            subjects.length > 0 && completed === subjects.length;

        return {
            student_id: student.student_id,
            admission_number: student.admission_number,
            full_name: student.full_name,
            report_card_published: Boolean(student.report_card_published),
            report_card_rejected: Boolean(student.report_card_rejected),
            report_card_resubmitted: Boolean(student.report_card_resubmitted),
            report_card_admin_comment: student.report_card_admin_comment || null,
            scores,
            score_details,
            subjects_completed: completed,
            total_obtained: total,
            average: isComplete
                ? Number((total / subjects.length).toFixed(2))
                : null,
            position: null
        };
    });

    // Same ranking rule as the report card: only students with every
    // subject are ranked, ties share a position.
    const ranked = studentRows.filter((student) => student.average !== null);

    for (const student of ranked) {
        student.position =
            1 +
            ranked.filter((other) => other.average > student.average).length;
    }

    // Readiness ---------------------------------------------------------

    const blockers = subjects.filter(
        (subject) =>
            subject.status !== "published" &&
            !(subject.status === "approved" && subject.is_complete)
    );

    const approvedCount = subjects.filter(
        (subject) => subject.status === "approved"
    ).length;

    return {
        class: schoolClass,
        academic_period: period,
        total_students: students.length,
        total_subjects: subjects.length,
        subjects,
        students: studentRows,
        can_publish:
            subjects.length > 0 &&
            students.length > 0 &&
            blockers.length === 0 &&
            approvedCount > 0,
        all_published:
            subjects.length > 0 &&
            subjects.every((subject) => subject.status === "published"),
        blockers: blockers.map(
            (subject) =>
                `${subject.subject_name}: ${blockerReason(subject)}`
        )
    };
};


const loadClassData = async (classId, periodId, db) => {
    const data = await getClassResultsData(classId, periodId, db);

    if (!data.schoolClass) {
        throw createError(404, "Class not found");
    }

    if (!data.period) {
        throw createError(404, "Academic period not found");
    }

    return data;
};


/*
|--------------------------------------------------------------------------
| CLASS RESULT SUMMARY
|--------------------------------------------------------------------------
*/
export const getClassResultSummary_handuller = async (
    class_id,
    academic_period_id
) => {
    const classId = positiveInt(class_id, "Class ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");

    const data = await loadClassData(classId, periodId);

    return buildClassSummary(data);
};


/*
|--------------------------------------------------------------------------
| PUBLISH WHOLE CLASS
|--------------------------------------------------------------------------
| Publishes every approved subject for the class and period.
| Refuses unless every subject is approved (or already published) and
| every student has a score in every subject.
|--------------------------------------------------------------------------
*/
export const publishClassResults_handuller = async ({
    class_id,
    academic_period_id,
    admin_id,
    admin_comment
}) => {
    const classId = positiveInt(class_id, "Class ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");
    const adminId = positiveInt(admin_id, "Admin ID");

    const comment =
        typeof admin_comment === "string" && admin_comment.trim()
            ? admin_comment.trim()
            : null;

    return withStudentResultTransaction(async (client) => {
        const data = await loadClassData(classId, periodId, client);
        const summary = buildClassSummary(data);

        if (summary.all_published) {
            throw createError(
                409,
                "All subjects for this class are already published"
            );
        }

        if (!summary.can_publish) {
            throw createError(
                409,
                summary.total_subjects === 0
                    ? "This class has no subjects"
                    : summary.total_students === 0
                        ? "This class has no students"
                        : `Class results cannot be published yet. ${summary.blockers.join("; ")}`
            );
        }

        const submissionIds = summary.subjects
            .filter((subject) => subject.status === "approved")
            .map((subject) => subject.submission_id);

        const published = await publishApprovedSubmissionsByIds(
            {
                submission_ids: submissionIds,
                admin_id: adminId,
                admin_comment: comment
            },
            client
        );

        if (published.length !== submissionIds.length) {
            throw createError(
                409,
                "Some submissions changed while publishing. Refresh and try again."
            );
        }

        return {
            message: "Class results published successfully",
            class_id: classId,
            academic_period_id: periodId,
            published_count: published.length,
            submissions: published
        };
    });
};

export const publishStudentReportCard_handuller = async ({
    student_id,
    academic_period_id,
    admin_id,
    admin_comment
}) => {
    const studentId = positiveInt(student_id, "Student ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");
    const adminId = positiveInt(admin_id, "Admin ID");

    return withStudentResultTransaction(async (client) => {
        const studentResult = await client.query(
            "SELECT class_id FROM students WHERE id = $1",
            [studentId]
        );
        const classId = studentResult.rows[0]?.class_id;
        if (!classId) throw createError(404, "Student not found");

        const data = await loadClassData(classId, periodId, client);
        const summary = buildClassSummary(data);
        const student = summary.students.find(
            (row) => Number(row.student_id) === studentId
        );
        if (!student) throw createError(404, "Student not found in this class");
        if (student.report_card_published) {
            throw createError(409, "This student's report card is already published");
        }
        if (summary.total_subjects === 0 || student.subjects_completed !== summary.total_subjects) {
            throw createError(409, "Every class subject must have a result before this report card can be published");
        }

        const unreviewed = summary.subjects.filter(
            (subject) => !["approved", "published"].includes(subject.status)
        );
        if (unreviewed.length) {
            throw createError(409, `Results must be approved by an admin first: ${unreviewed.map((subject) => subject.subject_name).join(", ")}`);
        }

        const publication = await publishStudentResultsForStudent({
            student_id: studentId,
            academic_period_id: periodId,
            admin_id: adminId
        }, client);
        await saveStudentReportCardDecision({
            student_id: studentId,
            academic_period_id: periodId,
            admin_id: adminId,
            admin_comment: cleanComment(admin_comment) || "",
            status: "published"
        }, client);
        return publication;
    });
};

export const rejectStudentReportCard_handuller = async ({
    student_id,
    academic_period_id,
    admin_id,
    admin_comment
}) => {
    const studentId = positiveInt(student_id, "Student ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");
    const adminId = positiveInt(admin_id, "Admin ID");
    const comment = cleanComment(admin_comment);
    if (!comment) throw createError(400, "Please provide a reason for rejection");

    return withStudentResultTransaction(async (client) => {
        const studentResult = await client.query(
            "SELECT class_id FROM students WHERE id = $1", [studentId]
        );
        const classId = studentResult.rows[0]?.class_id;
        if (!classId) throw createError(404, "Student not found");

        const summary = buildClassSummary(await loadClassData(classId, periodId, client));
        const student = summary.students.find((row) => Number(row.student_id) === studentId);
        if (!student) throw createError(404, "Student not found in this class");
        if (student.report_card_published) {
            throw createError(409, "A published report card cannot be rejected");
        }
        if (!student.subjects_completed) {
            throw createError(409, "This student has no uploaded results to reject");
        }
        return saveStudentReportCardDecision({
            student_id: studentId,
            academic_period_id: periodId,
            admin_id: adminId,
            admin_comment: comment
        }, client);
    });
};


/*
|--------------------------------------------------------------------------
| TEACHER: THEIR OWN SUBMISSIONS
|--------------------------------------------------------------------------
*/
export const getTeacherSubmissions_handuller = async (teacher_id) => {
    const teacherId = requireId(teacher_id, "teacher ID");

    return getTeacherSubmissions(teacherId);
};

// Awaiting admin review.
export const getTeacherSubmittedSubmissions_handuller = async (teacher_id) => {
    const teacherId = requireId(teacher_id, "teacher ID");

    return getTeacherSubmissionsByStatus(teacherId, ["submitted"]);
};

// "Approved" includes published, because published results were approved first.
export const getTeacherApprovedSubmissions_handuller = async (teacher_id) => {
    const teacherId = requireId(teacher_id, "teacher ID");

    return getTeacherSubmissionsByStatus(teacherId, ["approved", "published"]);
};


export const getTeacherSubmissionDetail_handuller = async (
    submission_id,
    teacher_id
) => {
    const submissionId = requireId(submission_id, "submission ID");
    const teacherId = requireId(teacher_id, "teacher ID");

    const submission = await getTeacherSubmissionById(
        submissionId,
        teacherId
    );

    if (!submission) {
        throw createError(404, "Submission not found");
    }

    const results = await getStudentResultsForReview(submissionId, "teacher");

    return { submission, results };
};


/*
|--------------------------------------------------------------------------
| TEACHER: APPROVED RESULTS FOR ONE OF THEIR CLASSES
|--------------------------------------------------------------------------
| Only subjects whose submission is approved or published are included,
| so a teacher never sees unreviewed scores. Positions appear only once
| every subject of the class is approved.
|--------------------------------------------------------------------------
*/
export const getTeacherClassApprovedResults_handuller = async (
    teacher,
    class_id,
    academic_period_id
) => {
    const classId = positiveInt(class_id, "Class ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");

    const isAssigned = (teacher?.class_assignments || []).some(
        (assignment) => Number(assignment.class_id) === classId
    );

    if (!isAssigned) {
        throw createError(403, "You are not assigned to this class");
    }

    const data = await loadClassData(classId, periodId);
    const summary = buildClassSummary(data);

    const isVisible = (subject) =>
        ["approved", "published"].includes(subject.status);

    const visibleSubjects = summary.subjects.filter(isVisible);

    const pendingSubjects = summary.subjects
        .filter((subject) => !isVisible(subject))
        .map((subject) => ({
            subject_name: subject.subject_name,
            status: subject.status
        }));

    const allApproved =
        summary.subjects.length > 0 && pendingSubjects.length === 0;

    const students = summary.students.map((student) => {
        const scores = {};
        const score_details = {};
        let total = 0;
        let completed = 0;

        for (const subject of visibleSubjects) {
            const value = student.scores[subject.subject_id];

            scores[subject.subject_id] = value ?? null;
            score_details[subject.subject_id] =
                student.score_details[subject.subject_id] ?? null;

            if (value !== null && value !== undefined) {
                total += value;
                completed += 1;
            }
        }

        const complete =
            visibleSubjects.length > 0 &&
            completed === visibleSubjects.length;

        return {
            student_id: student.student_id,
            admission_number: student.admission_number,
            full_name: student.full_name,
            scores,
            score_details,
            subjects_completed: completed,
            report_card_published: Boolean(student.report_card_published),
            report_card_rejected: Boolean(student.report_card_rejected),
            report_card_admin_comment: student.report_card_admin_comment || null,
            total_obtained: total,
            average: complete
                ? Number((total / visibleSubjects.length).toFixed(2))
                : null,
            position: allApproved ? student.position : null
        };
    });

    return {
        class: summary.class,
        academic_period: summary.academic_period,
        total_students: summary.total_students,
        total_subjects: summary.total_subjects,
        all_subjects_approved: allApproved,
        subjects: visibleSubjects.map((subject) => ({
            subject_id: subject.subject_id,
            subject_name: subject.subject_name,
            status: subject.status,
            teacher_name: subject.teacher_name
        })),
        pending_subjects: pendingSubjects,
        students
    };
};


/*
|--------------------------------------------------------------------------
| TEACHER: STUDENT-BY-STUDENT RESULTS OVERVIEW FOR ONE CLASS
|--------------------------------------------------------------------------
| Every student in the class with every subject the class offers.
|
| Scores are visible to the teacher when:
| - the subject is one the teacher teaches (any status: draft, submitted,
|   rejected, approved or published), or
| - the subject is approved or published (reviewed by an admin).
| Other teachers' unreviewed scores stay hidden.
|
| Each subject row carries result_id (the student_results.id of the
| existing record, or null when no result exists yet) so the teacher can
| update the existing record instead of creating a new one. result_id is
| null whenever the scores are hidden from this teacher.
|
| Position appears only once every subject is approved or published.
|--------------------------------------------------------------------------
*/
const REVIEWED_STATUSES = ["approved", "published"];

export const getTeacherClassResultsOverview_handuller = async (
    teacher,
    class_id,
    academic_period_id
) => {
    const classId = positiveInt(class_id, "Class ID");
    const periodId = positiveInt(academic_period_id, "Academic period ID");
    const teacherId = positiveInt(teacher?.id, "Teacher ID");

    const isAssigned = (teacher?.class_assignments || []).some(
        (assignment) => Number(assignment.class_id) === classId
    );

    if (!isAssigned) {
        throw createError(403, "You are not assigned to this class");
    }

    const summary = buildClassSummary(await loadClassData(classId, periodId));

    const isMine = (subject) =>
        Number(subject.class_subject_teacher_id) === teacherId ||
        Number(subject.teacher_id) === teacherId;

    const subjects = summary.subjects.map((subject) => ({
        ...subject,
        is_mine: isMine(subject),
        scores_visible:
            isMine(subject) || REVIEWED_STATUSES.includes(subject.status)
    }));

    const allReviewed =
        subjects.length > 0 &&
        subjects.every((subject) => REVIEWED_STATUSES.includes(subject.status));

    const allPublished =
        subjects.length > 0 &&
        subjects.every((subject) => subject.status === "published");

    const anyRejected = subjects.some((subject) => subject.status === "rejected");
    const anySubmitted = subjects.some((subject) => subject.status === "submitted");

    const students = summary.students.map((student) => {
        let total = 0;
        let scored = 0;

        const subjectRows = subjects.map((subject) => {
            const detail = subject.scores_visible
                ? student.score_details[subject.subject_id] ?? null
                : null;

            if (detail) {
                total += detail.total_score;
                scored += 1;
            }

            return {
                subject_id: subject.subject_id,
                class_subject_id: subject.class_subject_id,
                result_id: detail ? detail.result_id : null,
                admin_uploaded: detail ? detail.admin_uploaded : false,
                subject_name: subject.subject_name,
                submission_id: subject.submission_id,
                status: subject.status,
                source: subject.source,
                teacher_name: subject.teacher_name,
                is_mine: subject.is_mine,
                admin_comment: subject.admin_comment,
                scores_hidden: !subject.scores_visible,
                ca_score: detail ? detail.ca_score : null,
                exam_score: detail ? detail.exam_score : null,
                total_score: detail ? detail.total_score : null
            };
        });

        let status = "draft";

        const correctionsSent =
            Boolean(student.report_card_rejected) &&
            Boolean(student.report_card_resubmitted);

        if (
            (student.report_card_rejected && !student.report_card_resubmitted) ||
            anyRejected
        ) {
            status = "rejected";
        } else if (correctionsSent) {
            status = "submitted";
        } else if (student.report_card_published || allPublished) {
            status = "published";
        } else if (allReviewed) {
            status = "approved";
        } else if (anySubmitted) {
            status = "submitted";
        }

        return {
            student_id: student.student_id,
            admission_number: student.admission_number,
            full_name: student.full_name,
            class_name: summary.class.class_name,
            status,
            report_card_published: Boolean(student.report_card_published),
            report_card_rejected: Boolean(student.report_card_rejected),
            report_card_resubmitted: Boolean(student.report_card_resubmitted),
            report_card_admin_comment: student.report_card_admin_comment || null,
            subjects: subjectRows,
            subjects_scored: scored,
            total_subjects: subjects.length,
            total_obtained: total,
            average: scored > 0 ? Number((total / scored).toFixed(2)) : null,
            position: allReviewed ? student.position : null
        };
    });

    return {
        class: summary.class,
        academic_period: summary.academic_period,
        total_students: summary.total_students,
        total_subjects: summary.total_subjects,
        all_subjects_reviewed: allReviewed,
        my_subjects: subjects
            .filter((subject) => subject.is_mine)
            .map((subject) => ({
                class_subject_id: subject.class_subject_id,
                subject_id: subject.subject_id,
                subject_name: subject.subject_name,
                submission_id: subject.submission_id,
                status: subject.status,
                source: subject.source,
                admin_comment: subject.admin_comment,
                results_count: subject.results_count,
                total_students: subject.total_students,
                is_complete: subject.is_complete
            })),
        students
    };
};