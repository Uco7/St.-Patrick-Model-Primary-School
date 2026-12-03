import connectDb from "../db/st_db.js";

/*
|--------------------------------------------------------------------------
| SAVE A REPORT CARD DECISION (ADMIN)
|--------------------------------------------------------------------------
| Any new admin decision (reject again or publish) clears resubmitted_at,
| so a teacher's earlier correction never counts for a later review.
|--------------------------------------------------------------------------
*/
export const saveStudentReportCardDecision = async ({
    student_id,
    academic_period_id,
    admin_id,
    admin_comment,
    status = "rejected"
}, db = connectDb) => {
    const result = await db.query(`
        INSERT INTO student_result_review_decisions (
            student_id, academic_period_id, reviewed_by_admin_id,
            status, admin_comment, reviewed_at
        ) VALUES ($1, $2, $3, $5, $4, CURRENT_TIMESTAMP)
        ON CONFLICT (student_id, academic_period_id)
        DO UPDATE SET
            reviewed_by_admin_id = EXCLUDED.reviewed_by_admin_id,
            status = EXCLUDED.status,
            admin_comment = EXCLUDED.admin_comment,
            reviewed_at = CURRENT_TIMESTAMP,
            resubmitted_at = NULL
        RETURNING *
    `, [student_id, academic_period_id, admin_id, admin_comment || "", status]);
    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| TEACHER: SEND A REJECTED REPORT CARD BACK FOR ADMIN REVIEW
|--------------------------------------------------------------------------
| Allowed only when:
| 1. The student's report card decision is currently 'rejected'.
| 2. It has not already been resubmitted since that rejection.
| 3. The teacher has an active class-subject assignment in the
|    student's current class.
|
| The decision stays 'rejected' (so the results stay hidden from the
| student) and resubmitted_at records that the teacher has corrected it.
| The admin then publishes or rejects it again.
|--------------------------------------------------------------------------
*/
export const resubmitRejectedReportCard = async (
    { student_id, academic_period_id, teacher_id },
    db = connectDb
) => {
    const result = await db.query(`
        UPDATE student_result_review_decisions AS decisions

        SET resubmitted_at = CURRENT_TIMESTAMP

        FROM students

        WHERE decisions.student_id = $1
        AND decisions.academic_period_id = $2
        AND decisions.status = 'rejected'
        AND decisions.resubmitted_at IS NULL

        AND students.id = decisions.student_id

        AND EXISTS (
            SELECT 1
            FROM class_subjects
            WHERE class_subjects.class_id = students.class_id
            AND class_subjects.teacher_id = $3
            AND class_subjects.is_active = TRUE
        )

        RETURNING decisions.*
    `, [student_id, academic_period_id, teacher_id]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| PUBLISH ONE STUDENT'S RESULTS
|--------------------------------------------------------------------------
| Admin can publish only after at least one result has been saved.
| Publication belongs to one student and one academic period.
|
| db can receive a transaction client.
*/
export const publishStudentResultsForStudent = async (
    publication,
    db = connectDb
) => {
    const {
        student_id,
        academic_period_id,
        admin_id
    } = publication;

    const query = `
        INSERT INTO student_result_publications (
            student_id,
            academic_period_id,
            published_by_admin_id,
            published_at
        )

        SELECT
            students.id,
            academic_periods.id,
            $3,
            CURRENT_TIMESTAMP

        FROM students

        INNER JOIN academic_periods
            ON academic_periods.id = $2

        WHERE students.id = $1

        AND EXISTS (
            SELECT 1
            FROM student_results

            WHERE student_results.student_id = students.id
            AND student_results.academic_period_id = academic_periods.id
        )

        ON CONFLICT (student_id, academic_period_id)
        DO NOTHING

        RETURNING *
    `;

    const result = await db.query(query, [
        student_id,
        academic_period_id,
        admin_id
    ]);

    if (result.rows[0]) return result.rows[0];

    // Return the existing publication so the service can distinguish
    // an already-published report from a report with no saved results.
    const existingQuery = `
        SELECT *
        FROM student_result_publications
        WHERE student_id = $1
        AND academic_period_id = $2
    `;

    const existing = await db.query(existingQuery, [
        student_id,
        academic_period_id
    ]);

    return existing.rows[0] || null;
};