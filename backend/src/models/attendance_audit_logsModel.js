
import connectDb from "../db/st_db.js";


export const createAttendanceAuditTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS attendance_audit_logs (
            id SERIAL PRIMARY KEY,

            attendance_id INTEGER NOT NULL
                REFERENCES attendance(id) ON DELETE RESTRICT,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            changed_by_teacher_id INTEGER
                REFERENCES teachers(id) ON DELETE RESTRICT,

            changed_by_admin_id INTEGER
                REFERENCES admin(id) ON DELETE RESTRICT,

            old_status VARCHAR(20)
                CHECK (
                    old_status IS NULL
                    OR old_status IN ('present', 'absent', 'late')
                ),

            new_status VARCHAR(20) NOT NULL
                CHECK (
                    new_status IN ('present', 'absent', 'late')
                ),

            CHECK (
                changed_by_teacher_id IS NOT NULL
                OR changed_by_admin_id IS NOT NULL
            ),

            changed_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        )
    `;

    try {
        await connectDb.query(query);

        // Support existing audit tables.
        await connectDb.query(`
            ALTER TABLE attendance_audit_logs
            ADD COLUMN IF NOT EXISTS changed_by_admin_id INTEGER
            REFERENCES admin(id) ON DELETE RESTRICT
        `);

        // Allow admin changes without requiring a teacher ID.
        await connectDb.query(`
            ALTER TABLE attendance_audit_logs
            ALTER COLUMN changed_by_teacher_id DROP NOT NULL
        `);

        // Ensure every audit record identifies who made the change.
        await connectDb.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'attendance_audit_changed_by_check'
                ) THEN
                    ALTER TABLE attendance_audit_logs
                    ADD CONSTRAINT attendance_audit_changed_by_check
                    CHECK (
                        changed_by_teacher_id IS NOT NULL
                        OR changed_by_admin_id IS NOT NULL
                    );
                END IF;
            END $$;
        `);

        console.log("Attendance audit table created successfully");

    } catch (error) {
        console.error("Error creating attendance audit table:", error);
        throw error;
    }
};


// Create an attendance audit record.
// The client is passed from the attendance transaction.
export const createAttendanceAuditLog = async (
    client,
    attendance_id,
    student_id,
    changed_by_teacher_id,
    changed_by_admin_id,
    old_status,
    new_status
) => {
    const query = `
        INSERT INTO attendance_audit_logs (
            attendance_id,
            student_id,
            changed_by_teacher_id,
            changed_by_admin_id,
            old_status,
            new_status
        )
        VALUES ($1, $2, $3, $4, $5, $6)
        RETURNING *
    `;

    const result = await client.query(query, [
        attendance_id,
        student_id,
        changed_by_teacher_id || null,
        changed_by_admin_id || null,
        old_status,
        new_status
    ]);

    return result.rows[0];
};


// Get attendance audit history for one student.
export const getStudentAttendanceAuditHistory = async (
    student_id,
    page,
    limit
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            attendance_audit_logs.id,
            attendance_audit_logs.attendance_id,
            attendance_audit_logs.student_id,
            students.full_name AS student_name,

            attendance_audit_logs.changed_by_teacher_id,
            teachers.full_name AS teacher_name,

            attendance_audit_logs.changed_by_admin_id,
            admins.full_name AS admin_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN teachers.full_name
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN admins.full_name
            END AS changed_by_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN 'teacher'
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN 'admin'
            END AS changed_by_role,

            attendance_audit_logs.old_status,
            attendance_audit_logs.new_status,
            attendance_audit_logs.changed_at

        FROM attendance_audit_logs

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        LEFT JOIN teachers
            ON attendance_audit_logs.changed_by_teacher_id = teachers.id

        LEFT JOIN admin AS admins
            ON attendance_audit_logs.changed_by_admin_id = admins.id

        WHERE attendance_audit_logs.student_id = $1

        ORDER BY attendance_audit_logs.changed_at DESC

        LIMIT $2 OFFSET $3
    `;

    const result = await connectDb.query(query, [
        student_id,
        limit,
        offset
    ]);

    return result.rows;
};


// Count attendance audit records for one student.
export const countStudentAttendanceAuditHistory = async (student_id) => {
    const query = `
        SELECT COUNT(*) AS total
        FROM attendance_audit_logs
        WHERE student_id = $1
    `;

    const result = await connectDb.query(query, [student_id]);

    return Number(result.rows[0].total);
};


// Count school attendance audit records with optional filters.
export const countSchoolAttendanceAuditHistory = async (
    start_date,
    end_date,
    student_id,
    teacher_id,
    class_name,
    admin_id
) => {
    const query = `
        SELECT COUNT(*) AS total

        FROM attendance_audit_logs

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        WHERE (
            $1::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE >= $1::DATE
        )

        AND (
            $2::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE <= $2::DATE
        )

        AND (
            $3::INTEGER IS NULL
            OR attendance_audit_logs.student_id = $3::INTEGER
        )

        AND (
            $4::INTEGER IS NULL
            OR attendance_audit_logs.changed_by_teacher_id = $4::INTEGER
        )

        AND (
            $5::VARCHAR IS NULL
            OR students.class_name = $5::VARCHAR
        )

        AND (
            $6::INTEGER IS NULL
            OR attendance_audit_logs.changed_by_admin_id = $6::INTEGER
        )
    `;

    const result = await connectDb.query(query, [
        start_date || null,
        end_date || null,
        student_id || null,
        teacher_id || null,
        class_name || null,
        admin_id || null
    ]);

    return Number(result.rows[0].total);
};


// Get school attendance audit history with optional filters.
export const getSchoolAttendanceAuditHistory = async (
    page,
    limit,
    start_date,
    end_date,
    student_id,
    teacher_id,
    class_name,
    admin_id
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            attendance_audit_logs.id,
            attendance_audit_logs.attendance_id,
            attendance_audit_logs.student_id,
            students.full_name AS student_name,
            students.class_name,

            attendance_audit_logs.changed_by_teacher_id,
            teachers.full_name AS teacher_name,

            attendance_audit_logs.changed_by_admin_id,
            admins.full_name AS admin_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN teachers.full_name
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN admins.full_name
            END AS changed_by_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN 'teacher'
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN 'admin'
            END AS changed_by_role,

            attendance_audit_logs.old_status,
            attendance_audit_logs.new_status,
            attendance_audit_logs.changed_at

        FROM attendance_audit_logs

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        LEFT JOIN teachers
            ON attendance_audit_logs.changed_by_teacher_id = teachers.id

        LEFT JOIN admin AS admins
            ON attendance_audit_logs.changed_by_admin_id = admins.id

        WHERE (
            $1::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE >= $1::DATE
        )

        AND (
            $2::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE <= $2::DATE
        )

        AND (
            $3::INTEGER IS NULL
            OR attendance_audit_logs.student_id = $3::INTEGER
        )

        AND (
            $4::INTEGER IS NULL
            OR attendance_audit_logs.changed_by_teacher_id = $4::INTEGER
        )

        AND (
            $5::VARCHAR IS NULL
            OR students.class_name = $5::VARCHAR
        )

        AND (
            $6::INTEGER IS NULL
            OR attendance_audit_logs.changed_by_admin_id = $6::INTEGER
        )

        ORDER BY attendance_audit_logs.changed_at DESC

        LIMIT $7 OFFSET $8
    `;

    const result = await connectDb.query(query, [
        start_date || null,
        end_date || null,
        student_id || null,
        teacher_id || null,
        class_name || null,
        admin_id || null,
        limit,
        offset
    ]);

    return result.rows;
};


// Overall attendance audit statistics.
export const getSchoolAttendanceAuditLogStatistics = async () => {
    const query = `
        SELECT
            COUNT(*) AS total_changes,

            COUNT(*) FILTER (
                WHERE old_status IS NULL
            ) AS first_time_records,

            COUNT(*) FILTER (
                WHERE old_status = 'present'
                AND new_status = 'absent'
            ) AS present_to_absent,

            COUNT(*) FILTER (
                WHERE old_status = 'absent'
                AND new_status = 'present'
            ) AS absent_to_present

        FROM attendance_audit_logs
    `;

    const result = await connectDb.query(query);

    return {
        total_changes: Number(result.rows[0].total_changes),
        first_time_records: Number(result.rows[0].first_time_records),
        present_to_absent: Number(result.rows[0].present_to_absent),
        absent_to_present: Number(result.rows[0].absent_to_present)
    };
};


// Attendance audit statistics grouped by teacher.
export const getAttendanceAuditLogsStatisticsByTeacher = async (
    start_date,
    end_date,
    class_name
) => {
    const query = `
        SELECT
            attendance_audit_logs.changed_by_teacher_id,
            teachers.full_name AS teacher_name,
            COUNT(attendance_audit_logs.id) AS total_changes

        FROM attendance_audit_logs

        INNER JOIN teachers
            ON attendance_audit_logs.changed_by_teacher_id = teachers.id

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        WHERE (
            $1::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE >= $1::DATE
        )

        AND (
            $2::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE <= $2::DATE
        )

        AND (
            $3::VARCHAR IS NULL
            OR students.class_name = $3::VARCHAR
        )

        GROUP BY
            attendance_audit_logs.changed_by_teacher_id,
            teachers.full_name

        ORDER BY total_changes DESC
    `;

    const result = await connectDb.query(query, [
        start_date || null,
        end_date || null,
        class_name || null
    ]);

    return result.rows.map((row) => ({
        changed_by_teacher_id: Number(row.changed_by_teacher_id),
        teacher_name: row.teacher_name,
        total_changes: Number(row.total_changes)
    }));
};


// Attendance audit statistics grouped by class.
export const getAttendanceAuditStatisticsByClass = async (
    start_date,
    end_date
) => {
    const query = `
        SELECT
            students.class_name,
            COUNT(attendance_audit_logs.id) AS total_changes

        FROM attendance_audit_logs

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        WHERE (
            $1::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE >= $1::DATE
        )

        AND (
            $2::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE <= $2::DATE
        )

        GROUP BY students.class_name

        ORDER BY total_changes DESC
    `;

    const result = await connectDb.query(query, [
        start_date || null,
        end_date || null
    ]);

    return result.rows.map((row) => ({
        class_name: row.class_name,
        total_changes: Number(row.total_changes)
    }));
};


// Export attendance audit history for CSV.
export const getSchoolAttendanceAuditHistoryForCSV = async (
    start_date,
    end_date,
    student_id,
    teacher_id,
    class_name
) => {
    const query = `
        SELECT
            attendance_audit_logs.id,
            attendance_audit_logs.attendance_id,
            attendance_audit_logs.student_id,
            students.full_name AS student_name,
            students.class_name,

            attendance_audit_logs.changed_by_teacher_id,
            teachers.full_name AS teacher_name,

            attendance_audit_logs.changed_by_admin_id,
            admins.full_name AS admin_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN teachers.full_name
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN admins.full_name
            END AS changed_by_name,

            CASE
                WHEN attendance_audit_logs.changed_by_teacher_id IS NOT NULL
                    THEN 'teacher'
                WHEN attendance_audit_logs.changed_by_admin_id IS NOT NULL
                    THEN 'admin'
            END AS changed_by_role,

            attendance_audit_logs.old_status,
            attendance_audit_logs.new_status,
            attendance_audit_logs.changed_at

        FROM attendance_audit_logs

        INNER JOIN students
            ON attendance_audit_logs.student_id = students.id

        LEFT JOIN teachers
            ON attendance_audit_logs.changed_by_teacher_id = teachers.id

        LEFT JOIN admin AS admins
            ON attendance_audit_logs.changed_by_admin_id = admins.id

        WHERE (
            $1::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE >= $1::DATE
        )

        AND (
            $2::DATE IS NULL
            OR attendance_audit_logs.changed_at::DATE <= $2::DATE
        )

        AND (
            $3::INTEGER IS NULL
            OR attendance_audit_logs.student_id = $3::INTEGER
        )

        AND (
            $4::INTEGER IS NULL
            OR attendance_audit_logs.changed_by_teacher_id = $4::INTEGER
        )

        AND (
            $5::VARCHAR IS NULL
            OR students.class_name = $5::VARCHAR
        )

        ORDER BY attendance_audit_logs.changed_at DESC
    `;

    const result = await connectDb.query(query, [
        start_date || null,
        end_date || null,
        student_id || null,
        teacher_id || null,
        class_name || null
    ]);

    return result.rows;
};
