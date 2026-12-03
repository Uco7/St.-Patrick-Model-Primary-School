
import connectDb from "../db/st_db.js";

export const createStudentReportCommentsTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS student_report_comments (
            id SERIAL PRIMARY KEY,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            academic_period_id INTEGER NOT NULL
                REFERENCES academic_periods(id) ON DELETE RESTRICT,

            teacher_id INTEGER NOT NULL
                REFERENCES teachers(id) ON DELETE RESTRICT,

            teacher_comment TEXT NOT NULL,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            UNIQUE (student_id, academic_period_id)
        )
    `;

    try {
        await connectDb.query(query);
        console.log("Student report comments table created successfully");
    } catch (error) {
        console.error("Error creating student report comments table:", error);
        throw error;
    }
};


export const saveStudentReportComment = async (comment) => {
    const {
        student_id,
        academic_period_id,
        teacher_id,
        teacher_comment
    } = comment;

    const query = `
        INSERT INTO student_report_comments (
            student_id,
            academic_period_id,
            teacher_id,
            teacher_comment
        )
        SELECT
            students.id,
            $2,
            $3,
            $4
        FROM students

        WHERE students.id = $1

        AND EXISTS (
            SELECT 1
            FROM class_subjects
            WHERE class_subjects.class_id = students.class_id
            AND class_subjects.teacher_id = $3
            AND class_subjects.is_active = TRUE
        )

        ON CONFLICT (student_id, academic_period_id)

        DO UPDATE SET
            teacher_id = EXCLUDED.teacher_id,
            teacher_comment = EXCLUDED.teacher_comment,
            updated_at = CURRENT_TIMESTAMP

        RETURNING *
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_period_id,
        teacher_id,
        teacher_comment
    ]);

    if (result.rowCount === 0) {
        const error = new Error(
            "Student not found or teacher is not assigned to the student's class."
        );
        error.statusCode = 403;
        throw error;
    }

    return result.rows[0];
};


export const getStudentReportComment = async (
    student_id,
    academic_period_id
) => {
    const query = `
        SELECT
            student_report_comments.id,
            student_report_comments.student_id,
            student_report_comments.academic_period_id,
            student_report_comments.teacher_id,
            student_report_comments.teacher_comment,
            student_report_comments.created_at,
            student_report_comments.updated_at,
            teachers.full_name AS teacher_name

        FROM student_report_comments

        INNER JOIN teachers
            ON student_report_comments.teacher_id = teachers.id

        WHERE student_report_comments.student_id = $1
        AND student_report_comments.academic_period_id = $2
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_period_id
    ]);

    return result.rows[0] || null;
};
