import connectDb from "../db/st_db.js";


/*
|--------------------------------------------------------------------------
| TRANSACTION HELPER
|--------------------------------------------------------------------------
*/

export const withStudentResultTransaction = async (callback) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        const result = await callback(client);

        await client.query("COMMIT");

        return result;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


/*
|--------------------------------------------------------------------------
| CREATE STUDENT RESULTS AND PUBLICATIONS TABLES
|--------------------------------------------------------------------------
*/

export const createStudentResultsTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS student_results (
            id SERIAL PRIMARY KEY,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            class_subject_id INTEGER NOT NULL
                REFERENCES class_subjects(id) ON DELETE RESTRICT,

            academic_period_id INTEGER NOT NULL
                REFERENCES academic_periods(id) ON DELETE RESTRICT,

            teacher_id INTEGER
                REFERENCES teachers(id) ON DELETE RESTRICT,

            uploaded_by_admin_id INTEGER
                REFERENCES admin(id) ON DELETE RESTRICT,

            ca_score NUMERIC(5, 2) NOT NULL
                CHECK (ca_score >= 0 AND ca_score <= 40),

            exam_score NUMERIC(5, 2) NOT NULL
                CHECK (exam_score >= 0 AND exam_score <= 60),

            total_score NUMERIC(5, 2)
                GENERATED ALWAYS AS (ca_score + exam_score) STORED,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT result_uploader_check CHECK (
                (teacher_id IS NOT NULL AND uploaded_by_admin_id IS NULL)
                OR
                (teacher_id IS NULL AND uploaded_by_admin_id IS NOT NULL)
            ),

            UNIQUE (
                student_id,
                class_subject_id,
                academic_period_id
            )
        )
    `;

    try {
        await connectDb.query(query);

        // Individual student publication table.
        await connectDb.query(`
            CREATE TABLE IF NOT EXISTS student_result_publications (
                id SERIAL PRIMARY KEY,

                student_id INTEGER NOT NULL
                    REFERENCES students(id) ON DELETE RESTRICT,

                academic_period_id INTEGER NOT NULL
                    REFERENCES academic_periods(id) ON DELETE RESTRICT,

                published_by_admin_id INTEGER NOT NULL
                    REFERENCES admin(id) ON DELETE RESTRICT,

                published_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

                UNIQUE (student_id, academic_period_id)
            )
        `);

        await connectDb.query(`
            CREATE TABLE IF NOT EXISTS student_result_review_decisions (
                id SERIAL PRIMARY KEY,
                student_id INTEGER NOT NULL REFERENCES students(id) ON DELETE CASCADE,
                academic_period_id INTEGER NOT NULL REFERENCES academic_periods(id) ON DELETE CASCADE,
                reviewed_by_admin_id INTEGER NOT NULL REFERENCES admin(id) ON DELETE RESTRICT,
                status VARCHAR(20) NOT NULL CHECK (status IN ('rejected', 'published')),
                admin_comment TEXT NOT NULL DEFAULT '',
                reviewed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
                UNIQUE (student_id, academic_period_id)
            )
        `);
        await connectDb.query(`
            ALTER TABLE student_result_review_decisions
            DROP CONSTRAINT IF EXISTS student_result_review_decisions_status_check
        `);
        await connectDb.query(`
            ALTER TABLE student_result_review_decisions
            ADD CONSTRAINT student_result_review_decisions_status_check
            CHECK (status IN ('rejected', 'published'))
        `);

        // Set when a teacher sends corrected results back after the admin
        // rejected a report card. Cleared by the next admin decision.
        await connectDb.query(`
            ALTER TABLE student_result_review_decisions
            ADD COLUMN IF NOT EXISTS resubmitted_at TIMESTAMPTZ
        `);

        console.log(
            "Student results and publications tables created successfully"
        );

    } catch (error) {
        console.log(
            "Error creating student results tables:",
            error.message
        );

        throw error;
    }
};


/*
|--------------------------------------------------------------------------
| CREATE TEACHER STUDENT RESULT
|--------------------------------------------------------------------------
| A teacher can upload a result only when:
| 1. The student belongs to the assigned class.
| 2. The class-subject assignment is active.
| 3. The assignment belongs to the current teacher.
| 4. The submission is draft/rejected, or this is a missing result for a
|    student enrolled after the teacher's submission was published.
|
| db defaults to connectDb but can receive a transaction client.
|--------------------------------------------------------------------------
*/

export const createStudentResult = async (
    result,
    db = connectDb
) => {
    const {
        student_id,
        class_subject_id,
        academic_period_id,
        teacher_id,
        ca_score,
        exam_score
    } = result;

    const query = `
        INSERT INTO student_results (
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            ca_score,
            exam_score
        )

        SELECT
            students.id,
            class_subjects.id,
            $3,
            $4,
            $5,
            $6

        FROM students

        INNER JOIN class_subjects
            ON students.class_id = class_subjects.class_id

        WHERE students.id = $1
        AND class_subjects.id = $2
        AND class_subjects.teacher_id = $4
        AND class_subjects.is_active = TRUE

        AND EXISTS (
            SELECT 1
            FROM student_result_submissions

            WHERE student_result_submissions.class_subject_id =
                class_subjects.id

            AND student_result_submissions.academic_period_id = $3
            AND (
                (
                    student_result_submissions.teacher_id = $4
                    AND student_result_submissions.uploaded_by_admin_id IS NULL
                    AND student_result_submissions.status IN ('draft', 'rejected', 'submitted', 'approved')
                )

                OR (
                    student_result_submissions.status = 'published'
                    AND students.created_at >= student_result_submissions.published_at

                    AND NOT EXISTS (
                        SELECT 1
                        FROM student_result_publications
                        WHERE student_result_publications.student_id = students.id
                        AND student_result_publications.academic_period_id = $3
                    )

                    AND NOT EXISTS (
                        SELECT 1
                        FROM student_results existing_result
                        WHERE existing_result.student_id = students.id
                        AND existing_result.class_subject_id = class_subjects.id
                        AND existing_result.academic_period_id = $3
                    )
                )
            )
        )

        ON CONFLICT (
            student_id,
            class_subject_id,
            academic_period_id
        )
        DO UPDATE SET
            ca_score = EXCLUDED.ca_score,
            exam_score = EXCLUDED.exam_score,
            teacher_id = EXCLUDED.teacher_id,
            updated_at = CURRENT_TIMESTAMP
        WHERE student_results.teacher_id = EXCLUDED.teacher_id
        AND student_results.uploaded_by_admin_id IS NULL

        RETURNING
            id,
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            ca_score,
            exam_score,
            total_score,
            created_at
    `;

    const resultData = await db.query(query, [
        student_id,
        class_subject_id,
        academic_period_id,
        teacher_id,
        ca_score,
        exam_score
    ]);

    return resultData.rows[0];
};


/*
|--------------------------------------------------------------------------
| GET STUDENT RESULTS BY ACADEMIC PERIOD
|--------------------------------------------------------------------------
| Teacher results require a published class-subject submission.
| Admin results require publication for that individual student.
|
| Do not filter class_subjects by is_active here.
|--------------------------------------------------------------------------
*/

export const getStudentResultsByPeriod = async (
    student_id,
    academic_period_id
) => {
    const query = `
        SELECT
            student_results.id,
            students.id AS student_id,

            students.full_name,
            students.admission_number,
            students.gender,

            COALESCE(
                classes.class_name,
                students.class_name
            ) AS class_name,

            student_results.ca_score,
            student_results.exam_score,
            student_results.total_score,

            subjects.subject_name,

            academic_periods.academic_year,
            academic_periods.term

        FROM students

        CROSS JOIN academic_periods

        LEFT JOIN classes
            ON classes.id = students.class_id

        LEFT JOIN student_results
            ON students.id = student_results.student_id
            AND student_results.academic_period_id = academic_periods.id

        LEFT JOIN student_result_submissions
            ON student_result_submissions.class_subject_id =
                student_results.class_subject_id
            AND student_result_submissions.academic_period_id =
                student_results.academic_period_id
            AND student_result_submissions.status = 'published'
            AND student_result_submissions.reviewed_by IS NOT NULL
            AND student_result_submissions.published_at IS NOT NULL
            AND student_result_submissions.published_at >= student_results.created_at

        LEFT JOIN class_subjects
            ON student_results.class_subject_id = class_subjects.id

        LEFT JOIN subjects
            ON class_subjects.subject_id = subjects.id

        WHERE students.id = $1
        AND academic_periods.id = $2

        AND NOT EXISTS (
            SELECT 1
            FROM student_result_review_decisions srrd
            WHERE srrd.student_id = students.id
            AND srrd.academic_period_id = academic_periods.id
            AND srrd.status = 'rejected'
        )

        AND (
            student_results.id IS NULL

            OR student_result_submissions.id IS NOT NULL

            OR EXISTS (
                SELECT 1
                FROM student_result_publications

                WHERE student_result_publications.student_id =
                    student_results.student_id

                AND student_result_publications.academic_period_id =
                    student_results.academic_period_id
                AND student_result_publications.published_at >= student_results.created_at
            )
        )

        ORDER BY subjects.subject_name ASC
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_period_id
    ]);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| GET STUDENT CLASS POSITION
|--------------------------------------------------------------------------
| Ranking includes:
| - Teacher results whose class-subject submission is published.
| - Admin results whose individual student report is published.
|
| A student must have results for every subject assigned to
| their current class before receiving a class position.
|--------------------------------------------------------------------------
*/

export const getStudentClassPosition = async (
    student_id,
    academic_period_id
) => {
    const query = `
        WITH student_class AS (
            SELECT
                students.id AS student_id,
                students.class_id

            FROM students

            WHERE students.id = $1
        ),

        expected_subjects AS (
            SELECT
                class_subjects.class_id,

                COUNT(
                    DISTINCT class_subjects.subject_id
                ) AS total_subjects

            FROM class_subjects

            GROUP BY class_subjects.class_id
        ),

        visible_results AS (
            SELECT
                student_results.student_id,
                class_subjects.class_id,
                class_subjects.subject_id,

                AVG(
                    student_results.total_score
                ) AS subject_score

            FROM student_results

            INNER JOIN students
                ON students.id = student_results.student_id

            INNER JOIN class_subjects
                ON class_subjects.id =
                    student_results.class_subject_id
                AND class_subjects.class_id = students.class_id

            WHERE student_results.academic_period_id = $2

            AND (
                EXISTS (
                    SELECT 1

                    FROM student_result_submissions

                    WHERE student_result_submissions.class_subject_id =
                        student_results.class_subject_id

                    AND student_result_submissions.academic_period_id =
                        student_results.academic_period_id

                    AND student_result_submissions.status = 'published'
                    AND student_result_submissions.reviewed_by IS NOT NULL
                    AND student_result_submissions.published_at IS NOT NULL
                AND student_result_submissions.published_at >= student_results.created_at
                )

                OR EXISTS (
                    SELECT 1

                    FROM student_result_publications

                    WHERE student_result_publications.student_id =
                        student_results.student_id

                    AND student_result_publications.academic_period_id =
                        student_results.academic_period_id
                    AND student_result_publications.published_at >= student_results.created_at
                )
            )

            GROUP BY
                student_results.student_id,
                class_subjects.class_id,
                class_subjects.subject_id
        ),

        student_averages AS (
            SELECT
                visible_results.student_id,
                visible_results.class_id,

                ROUND(
                    AVG(visible_results.subject_score),
                    2
                ) AS average_score

            FROM visible_results

            INNER JOIN expected_subjects
                ON expected_subjects.class_id =
                    visible_results.class_id

            GROUP BY
                visible_results.student_id,
                visible_results.class_id,
                expected_subjects.total_subjects

            HAVING COUNT(
                DISTINCT visible_results.subject_id
            ) = expected_subjects.total_subjects
        ),

        student_ranking AS (
            SELECT
                student_averages.student_id,
                student_averages.class_id,
                student_averages.average_score,

                RANK() OVER (
                    PARTITION BY student_averages.class_id
                    ORDER BY student_averages.average_score DESC
                ) AS class_position

            FROM student_averages
        )

        SELECT
            student_class.student_id,

            student_ranking.average_score,
            student_ranking.class_position,

            (
                SELECT COUNT(*)

                FROM students

                WHERE students.class_id = student_class.class_id
            ) AS total_students

        FROM student_class

        LEFT JOIN student_ranking
            ON student_class.student_id =
                student_ranking.student_id
            AND student_class.class_id =
                student_ranking.class_id
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_period_id
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| UPDATE STUDENT RESULT
|--------------------------------------------------------------------------
| Only the owning teacher can update a result while the submission is
| still a draft, awaiting review (submitted), or has been rejected.
|
| Approved and published submissions are locked, with one exception:
| while the admin has rejected the student's report card and the teacher
| has not yet sent the corrections back (resubmitted_at IS NULL), the
| owning teacher can correct that student's result. In that correction
| case the subject submission may be owned by the admin; the result
| itself and the active class-subject assignment must still belong to
| this teacher.
|
| For draft/rejected/submitted edits the submission must belong to this
| teacher.
|--------------------------------------------------------------------------
*/

export const updateStudentResult = async (result) => {
    const {
        result_id,
        teacher_id,
        ca_score,
        exam_score
    } = result;

    const query = `
        UPDATE student_results

        SET
            ca_score = $3,
            exam_score = $4,
            updated_at = CURRENT_TIMESTAMP

        WHERE student_results.id = $1
        AND student_results.teacher_id = $2

        AND EXISTS (
            SELECT 1

            FROM class_subjects

            WHERE class_subjects.id =
                student_results.class_subject_id

            AND class_subjects.teacher_id = $2
            AND class_subjects.is_active = TRUE
        )

        AND EXISTS (
            SELECT 1

            FROM student_result_submissions

            WHERE student_result_submissions.class_subject_id =
                student_results.class_subject_id

            AND student_result_submissions.academic_period_id =
                student_results.academic_period_id

            AND (
                (
                    student_result_submissions.teacher_id = $2
                    AND student_result_submissions.status IN ('draft', 'rejected', 'submitted')
                )

                OR (
                    student_result_submissions.status IN ('approved', 'published')

                    AND EXISTS (
                        SELECT 1

                        FROM student_result_review_decisions srrd

                        WHERE srrd.student_id = student_results.student_id
                        AND srrd.academic_period_id =
                            student_results.academic_period_id
                        AND srrd.status = 'rejected'
                        AND srrd.resubmitted_at IS NULL
                    )
                )
            )
        )

        RETURNING
            id,
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            ca_score,
            exam_score,
            total_score,
            updated_at
    `;

    const resultData = await connectDb.query(query, [
        result_id,
        teacher_id,
        ca_score,
        exam_score
    ]);

    return resultData.rows[0];
};


/*
|--------------------------------------------------------------------------
| DELETE STUDENT RESULT
|--------------------------------------------------------------------------
| Only while the submission is a draft or rejected (not submitted).
| The submission must also belong to this teacher.
|--------------------------------------------------------------------------
*/

export const deleteStudentResult = async (
    result_id,
    teacher_id
) => {
    const query = `
        DELETE FROM student_results

        WHERE student_results.id = $1
        AND student_results.teacher_id = $2

        AND EXISTS (
            SELECT 1

            FROM class_subjects

            WHERE class_subjects.id =
                student_results.class_subject_id

            AND class_subjects.teacher_id = $2
            AND class_subjects.is_active = TRUE
        )

        AND EXISTS (
            SELECT 1

            FROM student_result_submissions

            WHERE student_result_submissions.class_subject_id =
                student_results.class_subject_id

            AND student_result_submissions.academic_period_id =
                student_results.academic_period_id

            AND student_result_submissions.teacher_id = $2

            AND student_result_submissions.status IN ('draft', 'rejected')
        )

        RETURNING
            id,
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            ca_score,
            exam_score
    `;

    const result = await connectDb.query(query, [
        result_id,
        teacher_id
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| GET CLASS SUBJECT RESULTS
|--------------------------------------------------------------------------
| Teacher must own the active class-subject assignment.
| Students are loaded using class_id.
|
| Also returns the submission status and whether an admin
| uploaded it, so the page can show the badge and lock itself.
| The UNIQUE (class_subject_id, academic_period_id) constraint on
| student_result_submissions guarantees at most one row per student.
|--------------------------------------------------------------------------
*/

export const getClassSubjectResults = async (
    class_subject_id,
    academic_period_id,
    teacher_id
) => {
    const query = `
        SELECT
            students.id AS student_id,
            students.admission_number,
            students.full_name,
            students.gender,

            COALESCE(
                classes.class_name,
                students.class_name
            ) AS class_name,

            class_subjects.id AS class_subject_id,
            subjects.subject_name,

            academic_periods.academic_year,
            academic_periods.term,

            student_results.id AS result_id,
            student_results.ca_score,
            student_results.exam_score,
            student_results.total_score,
            student_results.created_at AS result_created_at,

            srs.status AS submission_status,
            srs.uploaded_by_admin_id,
            srs.published_at AS submission_published_at

        FROM class_subjects

        INNER JOIN classes
            ON classes.id = class_subjects.class_id

        INNER JOIN students
            ON students.class_id = class_subjects.class_id

        INNER JOIN subjects
            ON subjects.id = class_subjects.subject_id

        INNER JOIN academic_periods
            ON academic_periods.id = $2

        LEFT JOIN student_results
            ON student_results.student_id = students.id
            AND student_results.class_subject_id = class_subjects.id
            AND student_results.academic_period_id = academic_periods.id

        LEFT JOIN student_result_submissions srs
            ON srs.class_subject_id = class_subjects.id
            AND srs.academic_period_id = academic_periods.id

        WHERE class_subjects.id = $1
        AND class_subjects.teacher_id = $3
        AND class_subjects.is_active = TRUE

        ORDER BY students.full_name ASC
    `;

    const result = await connectDb.query(query, [
        class_subject_id,
        academic_period_id,
        teacher_id
    ]);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| SUBMIT STUDENT RESULT SUBMISSION
|--------------------------------------------------------------------------
| A teacher can submit only an active assignment they own.
| Every student currently in the assigned class must have a result.
| Draft and rejected submissions can be submitted, and a submission that
| is still awaiting review (submitted) can be resubmitted after edits.
| Resubmitting clears the previous admin review (comment, reviewer).
|--------------------------------------------------------------------------
*/

export const submitStudentResultSubmission = async (submission) => {
    const {
        class_subject_id,
        academic_period_id,
        teacher_id
    } = submission;

    const query = `
        UPDATE student_result_submissions

        SET
            teacher_id = $3,
            uploaded_by_admin_id = NULL,
            status = 'submitted',
            reviewed_by = NULL,
            reviewed_at = NULL,
            admin_comment = NULL,
            submitted_at = CURRENT_TIMESTAMP,
            updated_at = CURRENT_TIMESTAMP

        WHERE class_subject_id = $1
        AND academic_period_id = $2
        AND (
            (
                teacher_id = $3
                AND uploaded_by_admin_id IS NULL
                AND status IN ('draft', 'rejected', 'submitted')
            )
            OR (
                status = 'published'
                AND EXISTS (
                    SELECT 1
                    FROM student_results late_result
                    WHERE late_result.class_subject_id = $1
                    AND late_result.academic_period_id = $2
                    AND late_result.created_at > student_result_submissions.published_at
                )
            )
        )

        AND EXISTS (
            SELECT 1

            FROM class_subjects

            WHERE class_subjects.id = $1
            AND class_subjects.teacher_id = $3
            AND class_subjects.is_active = TRUE
        )

        AND EXISTS (
            SELECT 1

            FROM class_subjects

            WHERE class_subjects.id = $1

            AND EXISTS (
                SELECT 1

                FROM students

                WHERE students.class_id = class_subjects.class_id
            )
        )

        AND NOT EXISTS (
            SELECT 1

            FROM students

            INNER JOIN class_subjects
                ON class_subjects.class_id = students.class_id

            WHERE class_subjects.id = $1

            AND NOT EXISTS (
                SELECT 1

                FROM student_results

                WHERE student_results.student_id = students.id
                AND student_results.class_subject_id = $1
                AND student_results.academic_period_id = $2
            )
        )

        RETURNING *
    `;

    const result = await connectDb.query(query, [
        class_subject_id,
        academic_period_id,
        teacher_id
    ]);

    return result.rows[0];
};


/*
|--------------------------------------------------------------------------
| GET STUDENT END-OF-SESSION RESULTS
|--------------------------------------------------------------------------
| Promotion history stores class names.
| Resolve those names to classes.id, then use class_id to find
| expected subjects and historical results.
|
| A result is visible when:
| 1. Its teacher submission is published; OR
| 2. The student's individual admin publication exists.
|
| Do not filter inactive class_subjects here.
|--------------------------------------------------------------------------
*/

export const getStudentEndOfSessionResultsModel = async (
    student_id,
    academic_year
) => {
    const query = `
        WITH student_class_history AS (

            SELECT
                classes.id AS class_id,
                classes.class_name

            FROM student_promotions

            INNER JOIN classes
                ON classes.class_name =
                    student_promotions.previous_class

            WHERE student_promotions.student_id = $1
            AND student_promotions.academic_year = $2

            UNION

            SELECT
                classes.id AS class_id,
                classes.class_name

            FROM student_promotions

            INNER JOIN classes
                ON classes.class_name =
                    student_promotions.promoted_class

            WHERE student_promotions.student_id = $1
            AND student_promotions.academic_year = $2

            UNION

            SELECT
                classes.id AS class_id,
                classes.class_name

            FROM students

            INNER JOIN classes
                ON classes.id = students.class_id

            WHERE students.id = $1
        ),

        expected_subjects AS (

            SELECT DISTINCT
                student_class_history.class_id,
                student_class_history.class_name,

                subjects.id AS subject_id,
                subjects.subject_name

            FROM student_class_history

            INNER JOIN class_subjects
                ON class_subjects.class_id =
                    student_class_history.class_id

            INNER JOIN subjects
                ON subjects.id = class_subjects.subject_id
        )

        SELECT
            students.id AS student_id,
            students.full_name,
            students.admission_number,
            students.gender,

            COALESCE(
                classes.class_name,
                students.class_name
            ) AS class_name,

            expected_subjects.class_name AS result_class,
            expected_subjects.subject_id,
            expected_subjects.subject_name,

            academic_periods.id AS academic_period_id,
            academic_periods.academic_year,
            academic_periods.term,

            published_result.ca_score,
            published_result.exam_score,
            published_result.total_score

        FROM students

        CROSS JOIN expected_subjects

        CROSS JOIN academic_periods

        LEFT JOIN classes
            ON classes.id = students.class_id

        LEFT JOIN LATERAL (

            SELECT
                student_results.ca_score,
                student_results.exam_score,
                student_results.total_score

            FROM student_results

            INNER JOIN class_subjects
                ON class_subjects.id =
                    student_results.class_subject_id

            WHERE student_results.student_id = students.id

            AND class_subjects.class_id =
                expected_subjects.class_id

            AND class_subjects.subject_id =
                expected_subjects.subject_id

            AND student_results.academic_period_id =
                academic_periods.id

            AND (
                EXISTS (
                    SELECT 1

                    FROM student_result_submissions

                    WHERE student_result_submissions.class_subject_id =
                        student_results.class_subject_id

                    AND student_result_submissions.academic_period_id =
                        student_results.academic_period_id

                    AND student_result_submissions.status = 'published'
                    AND student_result_submissions.reviewed_by IS NOT NULL
                    AND student_result_submissions.published_at IS NOT NULL
                AND student_result_submissions.published_at >= student_results.created_at
                )

                OR EXISTS (
                    SELECT 1

                    FROM student_result_publications

                    WHERE student_result_publications.student_id =
                        student_results.student_id

                    AND student_result_publications.academic_period_id =
                        student_results.academic_period_id
                    AND student_result_publications.published_at >= student_results.created_at
                )
            )

            ORDER BY student_results.created_at ASC

            LIMIT 1

        ) AS published_result ON TRUE

        WHERE students.id = $1
        AND academic_periods.academic_year = $2

        ORDER BY
            expected_subjects.class_name ASC,
            expected_subjects.subject_name ASC,
            academic_periods.id ASC
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_year
    ]);

    return result.rows;
};


/*
|--------------------------------------------------------------------------
| CREATE OR UPDATE ADMIN STUDENT RESULT
|--------------------------------------------------------------------------
| Admin enters results one student at a time.
|
| Rules:
| 1. Student must belong to the selected class.
| 2. Selected class subject must belong to that class.
| 3. Admin result is saved without creating a teacher submission.
| 4. Existing admin-owned results can be corrected before publication.
| 5. Teacher-owned results cannot be overwritten by this function.
| 6. Published student results cannot be changed.
|
| This function accepts a transaction client.
|--------------------------------------------------------------------------
*/

export const createAdminStudentResult = async (
    result,
    db = connectDb
) => {
    const {
        student_id,
        class_subject_id,
        academic_period_id,
        admin_id,
        ca_score,
        exam_score
    } = result;

    const query = `
        INSERT INTO student_results (
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            uploaded_by_admin_id,
            ca_score,
            exam_score
        )

        SELECT
            students.id,
            class_subjects.id,
            $3,
            NULL,
            $4,
            $5,
            $6

        FROM students

        INNER JOIN class_subjects
            ON students.class_id = class_subjects.class_id

        WHERE students.id = $1
        AND class_subjects.id = $2

        AND NOT EXISTS (
            SELECT 1

            FROM student_result_publications

            WHERE student_result_publications.student_id =
                students.id

            AND student_result_publications.academic_period_id = $3
        )

        ON CONFLICT (
            student_id,
            class_subject_id,
            academic_period_id
        )

        DO UPDATE SET
            ca_score = EXCLUDED.ca_score,
            exam_score = EXCLUDED.exam_score,
            uploaded_by_admin_id = EXCLUDED.uploaded_by_admin_id,
            updated_at = CURRENT_TIMESTAMP

        WHERE student_results.teacher_id IS NULL

        AND student_results.uploaded_by_admin_id IS NOT NULL

        AND NOT EXISTS (
            SELECT 1

            FROM student_result_publications

            WHERE student_result_publications.student_id =
                student_results.student_id

            AND student_result_publications.academic_period_id =
                student_results.academic_period_id
        )

        RETURNING
            id,
            student_id,
            class_subject_id,
            academic_period_id,
            teacher_id,
            uploaded_by_admin_id,
            ca_score,
            exam_score,
            total_score,
            created_at,
            updated_at
    `;

    const resultData = await db.query(query, [
        student_id,
        class_subject_id,
        academic_period_id,
        admin_id,
        ca_score,
        exam_score
    ]);

    return resultData.rows[0];
};