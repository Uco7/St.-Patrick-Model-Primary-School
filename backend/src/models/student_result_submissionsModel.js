import connectDb from "../db/st_db.js";

/*
|--------------------------------------------------------------------------
| CREATE STUDENT RESULT SUBMISSIONS TABLE
|--------------------------------------------------------------------------
*/

export const createStudentResultSubmissionsTable = async () => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS student_result_submissions (
            id SERIAL PRIMARY KEY,

            class_subject_id INTEGER NOT NULL
                REFERENCES class_subjects(id) ON DELETE RESTRICT,

            academic_period_id INTEGER NOT NULL
                REFERENCES academic_periods(id) ON DELETE RESTRICT,

            teacher_id INTEGER
                REFERENCES teachers(id) ON DELETE RESTRICT,

            uploaded_by_admin_id INTEGER
                REFERENCES admin(id) ON DELETE RESTRICT,

            status VARCHAR(20) NOT NULL DEFAULT 'draft'
                CHECK (
                    status IN (
                        'draft',
                        'submitted',
                        'rejected',
                        'approved',
                        'published'
                    )
                ),

            reviewed_by INTEGER
                REFERENCES admin(id) ON DELETE RESTRICT,

            admin_comment TEXT,

            submitted_at TIMESTAMPTZ,
            reviewed_at TIMESTAMPTZ,
            published_at TIMESTAMPTZ,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            UNIQUE (class_subject_id, academic_period_id),

            CONSTRAINT result_submission_uploader_check CHECK (
                (teacher_id IS NOT NULL AND uploaded_by_admin_id IS NULL)
                OR
                (teacher_id IS NULL AND uploaded_by_admin_id IS NOT NULL)
            )
        );
    `;

    try {
        await connectDb.query(createTableQuery);

        await connectDb.query(`
            ALTER TABLE student_result_submissions
            ALTER COLUMN teacher_id DROP NOT NULL;
        `);

        await connectDb.query(`
            ALTER TABLE student_result_submissions
            ADD COLUMN IF NOT EXISTS uploaded_by_admin_id INTEGER
            REFERENCES admin(id) ON DELETE RESTRICT;
        `);

        await connectDb.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'result_submission_uploader_check'
                      AND conrelid =
                          'student_result_submissions'::regclass
                ) THEN
                    ALTER TABLE student_result_submissions
                    ADD CONSTRAINT result_submission_uploader_check
                    CHECK (
                        (teacher_id IS NOT NULL AND uploaded_by_admin_id IS NULL)
                        OR
                        (teacher_id IS NULL AND uploaded_by_admin_id IS NOT NULL)
                    );
                END IF;
            END
            $$;
        `);

        console.log(
            "Student result submissions table created successfully"
        );

    } catch (error) {
        console.error(
            "Error creating student result submissions table:",
            error.message
        );

        throw error;
    }
};


/*
|--------------------------------------------------------------------------
| CREATE TEACHER RESULT SUBMISSION
|--------------------------------------------------------------------------
*/

export const createStudentResultSubmission = async (
    submission,
    db = connectDb
) => {
    const {
        class_subject_id,
        academic_period_id,
        teacher_id
    } = submission;

    const query = `
        INSERT INTO student_result_submissions (
            class_subject_id,
            academic_period_id,
            teacher_id
        )

        SELECT
            class_subjects.id,
            $2,
            $3

        FROM class_subjects

        WHERE class_subjects.id = $1
        AND class_subjects.teacher_id = $3
        AND class_subjects.is_active = TRUE

        ON CONFLICT (
            class_subject_id,
            academic_period_id
        )

        DO UPDATE SET
            status = CASE
                WHEN student_result_submissions.status = 'approved' THEN 'submitted'
                ELSE student_result_submissions.status
            END,
            reviewed_by = CASE
                WHEN student_result_submissions.status = 'approved' THEN NULL
                ELSE student_result_submissions.reviewed_by
            END,
            reviewed_at = CASE
                WHEN student_result_submissions.status = 'approved' THEN NULL
                ELSE student_result_submissions.reviewed_at
            END,
            admin_comment = CASE
                WHEN student_result_submissions.status = 'approved' THEN NULL
                ELSE student_result_submissions.admin_comment
            END,
            submitted_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE (
            (
                student_result_submissions.teacher_id = EXCLUDED.teacher_id
                AND student_result_submissions.uploaded_by_admin_id IS NULL
                AND student_result_submissions.status IN ('draft', 'rejected', 'submitted', 'approved')
            )
            OR student_result_submissions.status = 'published'
        )

        RETURNING *
    `;

    const result = await db.query(query, [
        class_subject_id,
        academic_period_id,
        teacher_id
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| GET ALL SUBMISSIONS FOR ADMIN REVIEW
|--------------------------------------------------------------------------
| Returns teacher submissions awaiting an admin action: submitted for
| approval or approved and waiting to be published.
|
| source          'teacher' | 'admin'
| total_students  students currently in the class
| results_count   students that already have a result for the subject
|--------------------------------------------------------------------------
*/

export const getSubmittedStudentResultSubmissions = async (view = "review") => {
    const statusFilter = view === "published"
        ? `srs.status = 'published'
           AND srs.reviewed_by IS NOT NULL
           AND srs.published_at IS NOT NULL`
        : `srs.teacher_id IS NOT NULL
           AND srs.uploaded_by_admin_id IS NULL
           AND srs.status IN ('submitted', 'approved')`;

    const query = `
        SELECT
            srs.id AS submission_id,
            srs.class_subject_id,
            srs.academic_period_id,
            srs.teacher_id,
            srs.uploaded_by_admin_id,
            srs.status,
            srs.admin_comment,
            srs.submitted_at,
            srs.reviewed_at,
            srs.published_at,
            srs.created_at,

            CASE
                WHEN srs.uploaded_by_admin_id IS NOT NULL THEN 'admin'
                ELSE 'teacher'
            END AS source,

            COALESCE(
                classes.class_name,
                class_subjects.class_name
            ) AS class_name,

            class_subjects.class_id,
            subjects.subject_name,

            academic_periods.academic_year,
            academic_periods.term,

            teachers.full_name AS teacher_name,

            (
                SELECT COUNT(*)::int
                FROM students
                WHERE students.class_id = class_subjects.class_id
            ) AS total_students,

            (
                SELECT COUNT(*)::int
                FROM student_results sr

                INNER JOIN students st
                    ON st.id = sr.student_id
                    AND st.class_id = class_subjects.class_id

                WHERE sr.class_subject_id = srs.class_subject_id
                AND sr.academic_period_id = srs.academic_period_id
            ) AS results_count

        FROM student_result_submissions srs

        INNER JOIN class_subjects
            ON class_subjects.id = srs.class_subject_id

        LEFT JOIN classes
            ON classes.id = class_subjects.class_id

        INNER JOIN subjects
            ON subjects.id = class_subjects.subject_id

        INNER JOIN academic_periods
            ON academic_periods.id = srs.academic_period_id

        LEFT JOIN teachers
            ON teachers.id = srs.teacher_id

        WHERE ${statusFilter}

        ORDER BY
            (srs.status = 'submitted') DESC,
            COALESCE(srs.submitted_at, srs.created_at) DESC
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| GET STUDENT RESULTS FOR ADMIN REVIEW
|--------------------------------------------------------------------------
| view:
|   "published" - published submissions
|   "teacher"   - any submission; the caller must already have checked that
|                 the teacher may see it (getTeacherSubmissionById does this)
|   "review"    - teacher submissions awaiting admin action
|--------------------------------------------------------------------------
*/

export const getStudentResultsForReview = async (submission_id, view = "review") => {
    const statusFilter = view === "published"
        ? `student_result_submissions.status = 'published'
           AND student_result_submissions.reviewed_by IS NOT NULL
           AND student_result_submissions.published_at IS NOT NULL`
        : view === "teacher"
            ? `TRUE`
            : `student_result_submissions.teacher_id IS NOT NULL
           AND student_result_submissions.uploaded_by_admin_id IS NULL
           AND student_result_submissions.status IN ('submitted', 'approved')`;

    const query = `
        SELECT
            student_result_submissions.id AS submission_id,
            student_result_submissions.status,
            student_result_submissions.admin_comment,
            student_result_submissions.uploaded_by_admin_id,

            class_subjects.id AS class_subject_id,
            class_subjects.class_id,

            COALESCE(
                classes.class_name,
                class_subjects.class_name
            ) AS class_name,

            students.id AS student_id,
            students.admission_number,
            students.full_name,

            student_results.id AS result_id,
            student_results.ca_score,
            student_results.exam_score,
            student_results.total_score,

            subjects.subject_name,

            academic_periods.academic_year,
            academic_periods.term,

            teachers.full_name AS teacher_name

        FROM student_result_submissions

        INNER JOIN class_subjects
            ON class_subjects.id =
                student_result_submissions.class_subject_id

        LEFT JOIN classes
            ON classes.id = class_subjects.class_id

        INNER JOIN subjects
            ON subjects.id = class_subjects.subject_id

        INNER JOIN academic_periods
            ON academic_periods.id =
                student_result_submissions.academic_period_id

        LEFT JOIN teachers
            ON teachers.id = student_result_submissions.teacher_id

        INNER JOIN students
            ON students.class_id = class_subjects.class_id

        LEFT JOIN student_results
            ON student_results.student_id = students.id
            AND student_results.class_subject_id =
                student_result_submissions.class_subject_id
            AND student_results.academic_period_id =
                student_result_submissions.academic_period_id

        WHERE student_result_submissions.id = $1
        AND ${statusFilter}

        ORDER BY students.full_name ASC
    `;

    const result = await connectDb.query(query, [
        submission_id
    ]);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| APPROVE STUDENT RESULT SUBMISSION
|--------------------------------------------------------------------------
| admin_comment is optional.
|--------------------------------------------------------------------------
*/

export const approveStudentResultSubmission = async (submission) => {
    const {
        submission_id,
        admin_id,
        admin_comment = null
    } = submission;

    const query = `
        UPDATE student_result_submissions

        SET
            status = 'approved',
            reviewed_by = $2,
            reviewed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP,
            admin_comment = $3

        WHERE id = $1
        AND status = 'submitted'

        RETURNING *
    `;

    const result = await connectDb.query(query, [
        submission_id,
        admin_id,
        admin_comment
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| REJECT STUDENT RESULT SUBMISSION
|--------------------------------------------------------------------------
*/

export const rejectStudentResultSubmission = async (submission) => {
    const {
        submission_id,
        admin_id,
        admin_comment
    } = submission;

    const query = `
        UPDATE student_result_submissions

        SET
            status = 'rejected',
            reviewed_by = $2,
            admin_comment = $3,
            reviewed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE id = $1
        AND status IN ('submitted', 'approved')

        RETURNING *
    `;

    const result = await connectDb.query(query, [
        submission_id,
        admin_id,
        admin_comment
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| GET TEACHER REJECTED SUBMISSIONS
|--------------------------------------------------------------------------
*/

export const getTeacherRejectedSubmissions = async (teacher_id) => {
    const query = `
        SELECT
            student_result_submissions.id AS submission_id,
            student_result_submissions.class_subject_id,
            student_result_submissions.academic_period_id,
            student_result_submissions.status,
            student_result_submissions.admin_comment,
            student_result_submissions.submitted_at,
            student_result_submissions.reviewed_at,

            COALESCE(
                classes.class_name,
                class_subjects.class_name
            ) AS class_name,

            class_subjects.class_id,
            subjects.subject_name,

            academic_periods.academic_year,
            academic_periods.term,

            admin.full_name AS admin_name

        FROM student_result_submissions

        INNER JOIN class_subjects
            ON class_subjects.id =
                student_result_submissions.class_subject_id

        LEFT JOIN classes
            ON classes.id = class_subjects.class_id

        INNER JOIN subjects
            ON subjects.id = class_subjects.subject_id

        INNER JOIN academic_periods
            ON academic_periods.id =
                student_result_submissions.academic_period_id

        LEFT JOIN admin
            ON admin.id = student_result_submissions.reviewed_by

        WHERE student_result_submissions.teacher_id = $1
        AND student_result_submissions.status = 'rejected'

        ORDER BY student_result_submissions.reviewed_at DESC
    `;

    const result = await connectDb.query(query, [
        teacher_id
    ]);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| PUBLISH REVIEWED STUDENT RESULTS
|--------------------------------------------------------------------------
| Publication is allowed only when:
|
| 1. The submission is awaiting review or has already been approved.
| 2. The class currently has students.
| 3. Every student in that class has a result for this
|    class subject and academic period.
|
| Works for both teacher and admin-uploaded submissions.
| admin_comment is optional; an existing comment is kept when none is sent.
|--------------------------------------------------------------------------
*/

export const publishStudentResultSubmission = async (submission) => {
    const {
        submission_id,
        admin_id,
        admin_comment = null
    } = submission;

    const query = `
        UPDATE student_result_submissions AS submissions

        SET
            status = 'published',
            reviewed_by = $2,
            reviewed_at = COALESCE(submissions.reviewed_at, CURRENT_TIMESTAMP),
            admin_comment = COALESCE($3, submissions.admin_comment),
            published_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        FROM class_subjects

        WHERE submissions.id = $1

        AND submissions.status IN ('submitted', 'approved')

        AND class_subjects.id = submissions.class_subject_id

        -- The class must contain at least one student.
        AND EXISTS (
            SELECT 1
            FROM students
            WHERE students.class_id = class_subjects.class_id
        )

        -- No student in the class may be missing this result.
        AND NOT EXISTS (
            SELECT 1
            FROM students

            WHERE students.class_id = class_subjects.class_id

            AND NOT EXISTS (
                SELECT 1
                FROM student_results

                WHERE student_results.student_id = students.id

                AND student_results.class_subject_id =
                    submissions.class_subject_id

                AND student_results.academic_period_id =
                    submissions.academic_period_id
            )
        )

        RETURNING submissions.*;
    `;

    const result = await connectDb.query(query, [
        submission_id,
        admin_id,
        admin_comment
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| CREATE ADMIN RESULT SUBMISSION
|--------------------------------------------------------------------------
| Admin-created submissions are approved immediately.
|--------------------------------------------------------------------------
*/

export const createAdminStudentResultSubmission = async (
    submission,
    db = connectDb
) => {
    const {
        class_subject_id,
        academic_period_id,
        admin_id
    } = submission;

    const query = `
        INSERT INTO student_result_submissions (
            class_subject_id,
            academic_period_id,
            teacher_id,
            uploaded_by_admin_id,
            status,
            reviewed_by,
            reviewed_at
        )

        SELECT
            class_subjects.id,
            $2,
            NULL,
            $3,
            'approved',
            $3,
            CURRENT_TIMESTAMP

        FROM class_subjects

        WHERE class_subjects.id = $1

        ON CONFLICT (
            class_subject_id,
            academic_period_id
        )

        DO UPDATE SET
            status = 'approved',
            uploaded_by_admin_id = EXCLUDED.uploaded_by_admin_id,
            reviewed_by = EXCLUDED.reviewed_by,
            reviewed_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE student_result_submissions.teacher_id IS NULL
        AND student_result_submissions.status <> 'published'

        RETURNING *
    `;

    const result = await db.query(query, [
        class_subject_id,
        academic_period_id,
        admin_id
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| CLASS RESULTS DATA
|--------------------------------------------------------------------------
| Raw data for one class and one academic period:
| - class and period details
| - students currently in the class
| - class subjects with their submission (teacher or admin-uploaded)
| - one score row per real student_results record
|
| Each score row carries the actual student_results.id (result_id) and
| class_subject_id so the service layer can match a score to the exact
| class-subject assignment and the frontend can update the existing record.
|
| Accepts a transaction client.
|--------------------------------------------------------------------------
*/

export const getClassResultsData = async (
    class_id,
    academic_period_id,
    db = connectDb
) => {
    const classResult = await db.query(
        `SELECT id, class_name FROM classes WHERE id = $1`,
        [class_id]
    );

    const periodResult = await db.query(
        `
        SELECT id, academic_year, term
        FROM academic_periods
        WHERE id = $1
        `,
        [academic_period_id]
    );

    const studentsResult = await db.query(
        `
        SELECT
            id AS student_id,
            admission_number,
            full_name,
            EXISTS (
                SELECT 1
                FROM student_result_publications srp
                WHERE srp.student_id = students.id
                AND srp.academic_period_id = $2
            ) AS report_card_published,
            EXISTS (
                SELECT 1
                FROM student_result_review_decisions srrd
                WHERE srrd.student_id = students.id
                AND srrd.academic_period_id = $2
                AND srrd.status = 'rejected'
            ) AS report_card_rejected,
            EXISTS (
                SELECT 1
                FROM student_result_review_decisions srrd
                WHERE srrd.student_id = students.id
                AND srrd.academic_period_id = $2
                AND srrd.status = 'rejected'
                AND srrd.resubmitted_at IS NOT NULL
            ) AS report_card_resubmitted,
            (
                SELECT srrd.admin_comment
                FROM student_result_review_decisions srrd
                WHERE srrd.student_id = students.id
                AND srrd.academic_period_id = $2
                ORDER BY srrd.reviewed_at DESC
                LIMIT 1
            ) AS report_card_admin_comment

        FROM students

        WHERE class_id = $1

        ORDER BY full_name ASC
        `,
        [class_id, academic_period_id]
    );

    const subjectsResult = await db.query(
        `
        SELECT
            cs.id AS class_subject_id,
            cs.subject_id,
            cs.is_active,
            cs.teacher_id AS class_subject_teacher_id,
            subjects.subject_name,

            srs.id AS submission_id,
            srs.status,
            srs.teacher_id,
            srs.uploaded_by_admin_id,
            srs.admin_comment,
            srs.submitted_at,
            srs.published_at,

            teachers.full_name AS teacher_name,

            (
                SELECT COUNT(*)::int
                FROM student_results sr

                INNER JOIN students st
                    ON st.id = sr.student_id
                    AND st.class_id = cs.class_id

                WHERE sr.class_subject_id = cs.id
                AND sr.academic_period_id = $2
            ) AS results_count

        FROM class_subjects cs

        INNER JOIN subjects
            ON subjects.id = cs.subject_id

        LEFT JOIN student_result_submissions srs
            ON srs.class_subject_id = cs.id
            AND srs.academic_period_id = $2

        LEFT JOIN teachers
            ON teachers.id = srs.teacher_id

        WHERE cs.class_id = $1
        AND (cs.is_active = TRUE OR srs.id IS NOT NULL)

        ORDER BY subjects.subject_name ASC, cs.id ASC
        `,
        [class_id, academic_period_id]
    );

    const scoresResult = await db.query(
        `
        SELECT
            sr.id AS result_id,
            sr.student_id,
            sr.class_subject_id,
            sr.uploaded_by_admin_id AS result_uploaded_by_admin_id,
            cs.subject_id,
            sr.ca_score,
            sr.exam_score,
            sr.total_score

        FROM student_results sr

        INNER JOIN students st
            ON st.id = sr.student_id
            AND st.class_id = $1

        INNER JOIN class_subjects cs
            ON cs.id = sr.class_subject_id
            AND cs.class_id = $1

        WHERE sr.academic_period_id = $2

        ORDER BY sr.student_id ASC, sr.class_subject_id ASC
        `,
        [class_id, academic_period_id]
    );

    return {
        schoolClass: classResult.rows[0] || null,
        period: periodResult.rows[0] || null,
        students: studentsResult.rows,
        subjectRows: subjectsResult.rows,
        scoreRows: scoresResult.rows
    };
};


/*
|--------------------------------------------------------------------------
| PUBLISH APPROVED SUBMISSIONS BY ID
|--------------------------------------------------------------------------
| Only submissions that are still approved are published.
| admin_comment is optional; existing comments are kept when none is sent.
|--------------------------------------------------------------------------
*/

export const publishApprovedSubmissionsByIds = async (
    { submission_ids, admin_id, admin_comment = null },
    db = connectDb
) => {
    const result = await db.query(
        `
        UPDATE student_result_submissions

        SET
            status = 'published',
            reviewed_by = $2,
            admin_comment = COALESCE($3, admin_comment),
            published_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE id = ANY($1::int[])
        AND status = 'approved'

        RETURNING *
        `,
        [submission_ids, admin_id, admin_comment]
    );

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| TEACHER SUBMISSIONS
|--------------------------------------------------------------------------
| A teacher sees:
| - submissions they own (teacher_id = them), and
| - submissions an admin uploaded for a class subject the teacher teaches
|   (read-only: those are already approved/published and the teacher
|   cannot change them).
|--------------------------------------------------------------------------
*/

const teacherSubmissionSelect = `
    SELECT
        srs.id AS submission_id,
        srs.class_subject_id,
        srs.academic_period_id,
        srs.status,
        srs.admin_comment,
        srs.submitted_at,
        srs.reviewed_at,
        srs.published_at,
        srs.created_at,
        srs.updated_at,
        srs.uploaded_by_admin_id,

        CASE
            WHEN srs.uploaded_by_admin_id IS NOT NULL THEN 'admin'
            ELSE 'teacher'
        END AS source,

        class_subjects.class_id,

        COALESCE(
            classes.class_name,
            class_subjects.class_name
        ) AS class_name,

        subjects.subject_name,
        academic_periods.academic_year,
        academic_periods.term,

        (
            SELECT COUNT(*)::int
            FROM students
            WHERE students.class_id = class_subjects.class_id
        ) AS total_students,

        (
            SELECT COUNT(*)::int
            FROM student_results sr
            INNER JOIN students st
                ON st.id = sr.student_id
                AND st.class_id = class_subjects.class_id
            WHERE sr.class_subject_id = srs.class_subject_id
            AND sr.academic_period_id = srs.academic_period_id
        ) AS results_count

    FROM student_result_submissions srs

    INNER JOIN class_subjects
        ON class_subjects.id = srs.class_subject_id

    LEFT JOIN classes
        ON classes.id = class_subjects.class_id

    INNER JOIN subjects
        ON subjects.id = class_subjects.subject_id

    INNER JOIN academic_periods
        ON academic_periods.id = srs.academic_period_id
`;

// Ownership rule shared by every teacher query ($1 = teacher id).
const teacherOwnsSubmission = (param) => `
    (
        srs.teacher_id = ${param}
        OR (
            srs.uploaded_by_admin_id IS NOT NULL
            AND class_subjects.teacher_id = ${param}
        )
    )
`;

// Every submission (all statuses) this teacher can see.
export const getTeacherSubmissions = async (teacher_id) => {
    // Seed a draft for each active assignment in the active term so the
    // teacher can see work that has not been scored or submitted yet.
    await connectDb.query(
        `
        INSERT INTO student_result_submissions (
            class_subject_id,
            academic_period_id,
            teacher_id,
            status
        )
        SELECT
            cs.id,
            ap.id,
            $1,
            'draft'
        FROM class_subjects cs
        CROSS JOIN academic_periods ap
        WHERE cs.teacher_id = $1
        AND cs.is_active = TRUE
        AND ap.is_active = TRUE
        ON CONFLICT (class_subject_id, academic_period_id) DO NOTHING
        `,
        [teacher_id]
    );

    // Older score uploads may predate submission tracking. Create their
    // matching draft rows so they appear in this teacher's submission list
    // and can be submitted for admin review.
    await connectDb.query(
        `
        INSERT INTO student_result_submissions (
            class_subject_id,
            academic_period_id,
            teacher_id,
            status
        )
        SELECT DISTINCT
            sr.class_subject_id,
            sr.academic_period_id,
            sr.teacher_id,
            'draft'
        FROM student_results sr
        WHERE sr.teacher_id = $1
        AND NOT EXISTS (
            SELECT 1
            FROM student_result_submissions existing
            WHERE existing.class_subject_id = sr.class_subject_id
            AND existing.academic_period_id = sr.academic_period_id
        )
        ON CONFLICT (class_subject_id, academic_period_id) DO NOTHING
        `,
        [teacher_id]
    );

    const result = await connectDb.query(
        `
        ${teacherSubmissionSelect}
        WHERE ${teacherOwnsSubmission("$1")}
        ORDER BY COALESCE(srs.submitted_at, srs.created_at) DESC
        `,
        [teacher_id]
    );

    return result.rows;
};

// This teacher's submissions in the given statuses (does not seed drafts).
export const getTeacherSubmissionsByStatus = async (teacher_id, statuses) => {
    const result = await connectDb.query(
        `
        ${teacherSubmissionSelect}
        WHERE ${teacherOwnsSubmission("$1")}
        AND srs.status = ANY($2::text[])
        ORDER BY COALESCE(srs.reviewed_at, srs.submitted_at, srs.created_at) DESC
        `,
        [teacher_id, statuses]
    );

    return result.rows;
};

// One submission, only if this teacher may see it.
export const getTeacherSubmissionById = async (submission_id, teacher_id) => {
    const result = await connectDb.query(
        `
        ${teacherSubmissionSelect}
        WHERE srs.id = $1
        AND ${teacherOwnsSubmission("$2")}
        `,
        [submission_id, teacher_id]
    );

    return result.rows[0] ?? null;
};