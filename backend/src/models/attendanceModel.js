import  connectDb  from "../db/st_db.js";
import { createAttendanceAuditLog } from "./attendance_audit_logsModel.js";

export const createAttendanceTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS attendance (
            id SERIAL PRIMARY KEY,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            teacher_id INTEGER
                REFERENCES teachers(id) ON DELETE RESTRICT,

            admin_id INTEGER
                REFERENCES admin(id) ON DELETE RESTRICT,

            attendance_date DATE NOT NULL DEFAULT CURRENT_DATE,

            status VARCHAR(20) NOT NULL
                CHECK (
                    status IN ('present', 'absent', 'late')
                ),

            CHECK (
                teacher_id IS NOT NULL OR admin_id IS NOT NULL
            ),

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            updated_at TIMESTAMPTZ,

            UNIQUE (student_id, attendance_date)
        )
    `;

    await connectDb.query(query);

    // Support existing attendance tables
    await connectDb.query(`
        ALTER TABLE attendance
        ADD COLUMN IF NOT EXISTS admin_id INTEGER
        REFERENCES admin(id) ON DELETE RESTRICT
    `);

    // Ensure an attendance record has a teacher or admin
    await connectDb.query(`
        DO $$
        BEGIN
            IF NOT EXISTS (
                SELECT 1
                FROM pg_constraint
                WHERE conname = 'attendance_marked_by_check'
            ) THEN
                ALTER TABLE attendance
                ADD CONSTRAINT attendance_marked_by_check
                CHECK (
                    teacher_id IS NOT NULL OR admin_id IS NOT NULL
                );
            END IF;
        END $$;
    `);

    console.log("Attendance table created successfully");
};

export const markStudentAttendance = async (attendance) => {
    const {
        student_id,
        teacher_id,
        admin_id,
        attendance_date,
        status
    } = attendance;

    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        // 1. Check whether attendance already exists
        const existingResult = await client.query(
            `SELECT
                id,
                status
            FROM attendance
            WHERE student_id = $1
            AND attendance_date = $2
            FOR UPDATE`,
            [student_id, attendance_date]
        );

        const existingAttendance = existingResult.rows[0];

        const old_status = existingAttendance
            ? existingAttendance.status
            : null;

        // 2. Insert new attendance or update an existing record
        const query = `
            INSERT INTO attendance (
                student_id,
                teacher_id,
                admin_id,
                attendance_date,
                status
            )
            VALUES ($1, $2, $3, $4, $5)

            ON CONFLICT (student_id, attendance_date)
            DO UPDATE SET
                teacher_id = EXCLUDED.teacher_id,
                admin_id = EXCLUDED.admin_id,
                status = EXCLUDED.status,
                updated_at = CURRENT_TIMESTAMP

            WHERE attendance.status IS DISTINCT FROM EXCLUDED.status

            RETURNING *
        `;

        const result = await client.query(query, [
            student_id,
            teacher_id || null,
            admin_id || null,
            attendance_date,
            status
        ]);

        let savedAttendance = result.rows[0];

        // 3. Retrieve existing record if status was unchanged
        if (!savedAttendance) {
            const unchangedResult = await client.query(
                `SELECT *
                FROM attendance
                WHERE student_id = $1
                AND attendance_date = $2`,
                [student_id, attendance_date]
            );

            savedAttendance = unchangedResult.rows[0];
        }

        // 4. Create audit log only for new or changed attendance
        if (!existingAttendance || old_status !== status) {
            await createAttendanceAuditLog(
                client,
                savedAttendance.id,
                student_id,
                teacher_id || null,
                admin_id || null,
                old_status,
                status
            );
        }

        // 5. Commit transaction
        await client.query("COMMIT");

        return savedAttendance;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};



// export const markStudentAttendance = async (attendance) => {
//     const {
//         student_id,
//         teacher_id,
//         attendance_date,
//         status
//     } = attendance;

//     // const query = `
//     //     INSERT INTO attendance (
//     //         student_id,
//     //         teacher_id,
//     //         attendance_date,
//     //         status
//     //     )
//     //     VALUES ($1, $2, $3, $4)
//     //     RETURNING *
//     // `;
//     // with this query attendance can be corrected without making duplicates records
// const query = `
//     INSERT INTO attendance (
//         student_id,
//         teacher_id,
//         attendance_date,
//         status
//     )
//     VALUES ($1, $2, $3, $4)

// ON CONFLICT (student_id, attendance_date)
// DO UPDATE SET
//     status = EXCLUDED.status,
//     updated_at = CURRENT_TIMESTAMP

//     RETURNING *
// `;

//     const result = await connectDb.query(query, [
//         student_id,
//         teacher_id,
//         attendance_date,
//         status
//     ]);

//     return result.rows[0];
// };

// export const markBulkStudentAttendance = async (
//     attendanceRecords
// ) => {
//     const results = [];

//     for (const attendance of attendanceRecords) {
//         const {
//             student_id,
//             teacher_id,
//             attendance_date,
//             status
//         } = attendance;

//         const result = await connectDb.query(
//             `INSERT INTO attendance (
//                 student_id,
//                 teacher_id,
//                 attendance_date,
//                 status
//             )
//             VALUES ($1, $2, $3, $4)
//             ON CONFLICT (student_id, attendance_date)
//             DO UPDATE SET
//                 status = EXCLUDED.status,
//                 teacher_id = EXCLUDED.teacher_id
//             RETURNING *`,
//             [
//                 student_id,
//                 teacher_id,
//                 attendance_date,
//                 status
//             ]
//         );

//         results.push(result.rows[0]);
//     }

//     return results;
// };

// export const markBulkStudentAttendance = async (
//     attendanceRecords
// ) => {
//     const client = await connectDb.connect();

//     try {
//         // Start transaction
//         await client.query("BEGIN");

//         const results = [];

//         for (const attendance of attendanceRecords) {
//             const {
//                 student_id,
//                 teacher_id,
//                 attendance_date,
//                 status
//             } = attendance;

//             const query = `
//                 INSERT INTO attendance (
//                     student_id,
//                     teacher_id,
//                     attendance_date,
//                     status
//                 )
//                 VALUES ($1, $2, $3, $4)

//         ON CONFLICT (student_id, attendance_date)
//         DO UPDATE SET
//             status = EXCLUDED.status,
//             updated_at = CURRENT_TIMESTAMP

//                 RETURNING *
//             `;

//             const result = await client.query(query, [
//                 student_id,
//                 teacher_id,
//                 attendance_date,
//                 status
//             ]);

//             results.push(result.rows[0]);
//         }

//         // Save all attendance records
//         await client.query("COMMIT");

//         return results;

//     } catch (error) {

//         // Cancel all changes if something fails
//         await client.query("ROLLBACK");

//         throw error;

//     } finally {

//         // Release the connection
//         client.release();
//     }
// };


export const markBulkStudentAttendance = async (
    attendanceRecords
) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        const results = [];

        for (const attendance of attendanceRecords) {
            const {
                student_id,
                teacher_id,
                admin_id,
                attendance_date,
                status
            } = attendance;

            // 1. Check whether attendance already exists
            const existingResult = await client.query(
                `SELECT
                    id,
                    status
                FROM attendance
                WHERE student_id = $1
                AND attendance_date = $2
                FOR UPDATE`,
                [student_id, attendance_date]
            );

            const existingAttendance = existingResult.rows[0];

            const old_status = existingAttendance
                ? existingAttendance.status
                : null;

            // 2. Insert or update attendance
            const query = `
                INSERT INTO attendance (
                    student_id,
                    teacher_id,
                    admin_id,
                    attendance_date,
                    status
                )
                VALUES ($1, $2, $3, $4, $5)

                ON CONFLICT (student_id, attendance_date)
                DO UPDATE SET
                    teacher_id = EXCLUDED.teacher_id,
                    admin_id = EXCLUDED.admin_id,
                    status = EXCLUDED.status,
                    updated_at = CURRENT_TIMESTAMP

                WHERE attendance.status IS DISTINCT FROM EXCLUDED.status

                RETURNING *
            `;

            const result = await client.query(query, [
                student_id,
                teacher_id || null,
                admin_id || null,
                attendance_date,
                status
            ]);

            let savedAttendance = result.rows[0];

            // 3. Retrieve the existing record if status is unchanged
            if (!savedAttendance) {
                const unchangedResult = await client.query(
                    `SELECT *
                    FROM attendance
                    WHERE student_id = $1
                    AND attendance_date = $2`,
                    [student_id, attendance_date]
                );

                savedAttendance = unchangedResult.rows[0];
            }

            // 4. Create audit log only for new or changed attendance
            if (!existingAttendance || old_status !== status) {
                await createAttendanceAuditLog(
                    client,
                    savedAttendance.id,
                    student_id,
                    teacher_id || null,
                    admin_id || null,
                    old_status,
                    status
                );
            }

            results.push(savedAttendance);
        }

        // 5. Save all records together
        await client.query("COMMIT");

        return results;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


export const getAttendanceByClass = async (
    class_name,
    attendance_date,
    page = 1,
    limit = 20
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            attendance.id,
            attendance.student_id,
            students.admission_number,
            students.full_name,
            students.gender,
            students.class_name,
            attendance.teacher_id,
            attendance.attendance_date,
            attendance.status,
            attendance.created_at
        FROM attendance
        INNER JOIN students
            ON attendance.student_id = students.id
        WHERE students.class_name = $1
        AND attendance.attendance_date = $2
        ORDER BY students.full_name ASC
        LIMIT $3 OFFSET $4
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date,
        limit,
        offset
    ]);

    return result.rows;
};
export const countAttendanceByClass = async (
    class_name,
    attendance_date
) => {
    const query = `
        SELECT COUNT(*) AS total
        FROM attendance
        INNER JOIN students
            ON attendance.student_id = students.id
        WHERE students.class_name = $1
        AND attendance.attendance_date = $2
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date
    ]);

    return Number(result.rows[0].total);
};



export const getAdminClassAttendanceReport = async (
    class_name,
    attendance_date
) => {
    const query = `
        SELECT
            students.id AS student_id,
            students.admission_number,
            students.full_name,
            students.gender,
            students.class_name,
            attendance.id AS attendance_id,
            attendance.teacher_id,
            attendance.attendance_date,
            COALESCE(attendance.status, 'not marked') AS status,
            attendance.created_at

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date = $2

        WHERE students.class_name = $1

        ORDER BY students.full_name ASC
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date
    ]);

    return result.rows;
};



export const getStudentAttendanceSummary = async (
    student_id,
    academic_period_id
) => {
    const query = `
        WITH student_class AS (
            SELECT
                students.id,
                students.class_id
            FROM students
            WHERE students.id = $1
        ),

        class_attendance_dates AS (
            SELECT DISTINCT
                attendance.attendance_date

            FROM attendance

            INNER JOIN students
                ON attendance.student_id = students.id

            INNER JOIN academic_periods
                ON attendance.attendance_date
                   BETWEEN academic_periods.start_date
                   AND academic_periods.end_date

            WHERE students.class_id = (
                SELECT student_class.class_id
                FROM student_class
            )

            AND academic_periods.id = $2
        ),

        student_attendance AS (
            SELECT
                class_attendance_dates.attendance_date,
                attendance.status

            FROM class_attendance_dates

            LEFT JOIN attendance
                ON attendance.attendance_date =
                   class_attendance_dates.attendance_date

                AND attendance.student_id = $1
        )

        SELECT
            COUNT(*) AS total_school_days,

            COUNT(*) FILTER (
                WHERE status = 'present'
            ) AS days_present,

            COUNT(*) FILTER (
                WHERE status = 'absent'
            ) AS days_absent,

            COUNT(*) FILTER (
                WHERE status = 'late'
            ) AS days_late,

            ROUND(
                COUNT(*) FILTER (
                    WHERE status IN ('present', 'late')
                )::NUMERIC
                / NULLIF(COUNT(*), 0) * 100,
                2
            ) AS attendance_percentage

        FROM student_attendance
    `;

    const result = await connectDb.query(query, [
        student_id,
        academic_period_id
    ]);

    return result.rows[0];
};




export const getAttendanceStatisticsByClass = async (
    class_name,
    attendance_date
) => {
    const query = `
        SELECT
            attendance.status,
            COUNT(*) AS total
        FROM attendance
        INNER JOIN students
            ON attendance.student_id = students.id
        WHERE students.class_name = $1
        AND attendance.attendance_date = $2
        GROUP BY attendance.status
        ORDER BY attendance.status
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date
    ]);

    return result.rows;
};
export const getAttendanceSummaryByClass = async (
    class_name,
    attendance_date
) => {
    const query = `
        SELECT
            COUNT(students.id) AS total_students,

            COUNT(attendance.id) AS marked_students,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_students,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_students,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_students,

            COUNT(*) FILTER (
                WHERE attendance.id IS NULL
            ) AS unmarked_students

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date = $2

        WHERE students.class_name = $1
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date
    ]);

    return result.rows[0];
};

export const getUnmarkedStudentsByClass = async (
    class_name,
    attendance_date,
    page = 1,
    limit = 20
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            students.id,
            students.admission_number,
            students.full_name,
            students.gender,
            students.class_name
        FROM students
        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date = $2
        WHERE students.class_name = $1
        AND attendance.id IS NULL
        ORDER BY students.full_name ASC
        LIMIT $3 OFFSET $4
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date,
        limit,
        offset
    ]);

    return result.rows;
};
export const countUnmarkedStudentsByClass = async (
    class_name,
    attendance_date
) => {
    const query = `
        SELECT COUNT(students.id) AS total
        FROM students
        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date = $2
        WHERE students.class_name = $1
        AND attendance.id IS NULL
    `;

    const result = await connectDb.query(query, [
        class_name,
        attendance_date
    ]);

    return Number(result.rows[0].total);
};


export const getStudentAttendanceHistory = async (
    student_id,
    start_date,
    end_date,
    page = 1,
    limit = 20
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            attendance.id,
            attendance.student_id,
            students.admission_number,
            students.full_name,
            students.class_name,
            attendance.attendance_date,
            attendance.status,
            attendance.created_at
        FROM attendance
        INNER JOIN students
            ON attendance.student_id = students.id
        WHERE attendance.student_id = $1
        AND attendance.attendance_date BETWEEN $2 AND $3
        ORDER BY attendance.attendance_date DESC
        LIMIT $4 OFFSET $5
    `;

    const result = await connectDb.query(query, [
        student_id,
        start_date,
        end_date,
        limit,
        offset
    ]);

    return result.rows;
};

export const countStudentAttendanceHistory = async (
    student_id,
    start_date,
    end_date
) => {
    const query = `
        SELECT COUNT(attendance.id) AS total
        FROM attendance
        WHERE attendance.student_id = $1
        AND attendance.attendance_date BETWEEN $2 AND $3
    `;

    const result = await connectDb.query(query, [
        student_id,
        start_date,
        end_date
    ]);

    return Number(result.rows[0].total);
};

// export const getStudentAttendanceStatistics = async (student_id) => {
//     const query = `
//         SELECT
//             COUNT(*) AS total_days,
//             COUNT(*) FILTER (
//                 WHERE attendance.status = 'present'
//             ) AS present_days,
//             COUNT(*) FILTER (
//                 WHERE attendance.status = 'absent'
//             ) AS absent_days,
//             COUNT(*) FILTER (
//                 WHERE attendance.status = 'late'
//             ) AS late_days
//         FROM attendance
//         WHERE attendance.student_id = $1
//     `;

//     const result = await connectDb.query(query, [student_id]);

//     return result.rows[0];
// };


export const getStudentAttendanceStatistics = async (
    student_id,
    start_date,
    end_date
) => {
    const query = `
        SELECT
            COUNT(*) AS total_days,
            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_days,
            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_days,
            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_days
        FROM attendance
        WHERE attendance.student_id = $1
        AND attendance.attendance_date BETWEEN $2 AND $3
    `;

    const result = await connectDb.query(query, [
        student_id,
        start_date,
        end_date
    ]);

    return result.rows[0];
};
export const getClassAttendanceReport = async (
    class_name,
    start_date,
    end_date,
    page = 1,
    limit = 20
) => {
    const offset = (page - 1) * limit;

    const query = `
        SELECT
            students.id AS student_id,
            students.admission_number,
            students.full_name,
            COUNT(attendance.id) AS total_days,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_days,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_days,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_days

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date BETWEEN $2 AND $3

        WHERE students.class_name = $1

        GROUP BY
            students.id,
            students.admission_number,
            students.full_name

        ORDER BY students.full_name ASC
        LIMIT $4 OFFSET $5
    `;

    const result = await connectDb.query(query, [
        class_name,
        start_date,
        end_date,
        limit,
        offset
    ]);

    return result.rows;
};

export const getClassAttendanceSummaryByDateRange = async (
    class_name,
    start_date,
    end_date
) => {
    const query = `
        SELECT
            COUNT(DISTINCT students.id) AS total_students,

            COUNT(attendance.id) AS total_attendance_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_records

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date BETWEEN $2 AND $3

        WHERE students.class_name = $1
    `;

    const result = await connectDb.query(query, [
        class_name,
        start_date,
        end_date
    ]);

    return result.rows[0];
};

export const getDailyClassAttendanceSummary = async (
    class_name,
    start_date,
    end_date
) => {
    const query = `
        SELECT
            daily_attendance.attendance_date,

            COUNT(DISTINCT students.id) AS total_students,

            COUNT(attendance.id) AS total_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_records,

            COUNT(*) FILTER (
                WHERE attendance.id IS NULL
            ) AS unmarked_records

        FROM (
            SELECT DISTINCT attendance.attendance_date
            FROM attendance
            WHERE attendance.attendance_date BETWEEN $2 AND $3
        ) AS daily_attendance

        CROSS JOIN students

        LEFT JOIN attendance
            ON attendance.student_id = students.id
            AND attendance.attendance_date = daily_attendance.attendance_date

        WHERE students.class_name = $1

        GROUP BY daily_attendance.attendance_date

        ORDER BY daily_attendance.attendance_date ASC
    `;

    const result = await connectDb.query(query, [
        class_name,
        start_date,
        end_date
    ]);

    return result.rows;
};

export const getSchoolAttendanceSummaryByDateRange = async (
    start_date,
    end_date
) => {
    const query = `
        SELECT
            COUNT(DISTINCT students.id) AS total_students,

            COUNT(attendance.id) AS total_attendance_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_records,

            COUNT(*) FILTER (
                WHERE attendance.id IS NULL
            ) AS unmarked_records

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date BETWEEN $1 AND $2
    `;

    const result = await connectDb.query(query, [
        start_date,
        end_date
    ]);

    return result.rows[0];
};



export const getSchoolDailyAttendanceSummary = async (
    attendance_date
) => {
    const query = `
        SELECT
            COUNT(students.id) AS total_students,

            COUNT(attendance.id) AS total_attendance_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'present'
            ) AS present_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'absent'
            ) AS absent_records,

            COUNT(*) FILTER (
                WHERE attendance.status = 'late'
            ) AS late_records,

            COUNT(*) FILTER (
                WHERE attendance.id IS NULL
            ) AS unmarked_records

        FROM students

        LEFT JOIN attendance
            ON students.id = attendance.student_id
            AND attendance.attendance_date = $1
    `;

    const result = await connectDb.query(query, [
        attendance_date
    ]);

    return result.rows[0];
};
