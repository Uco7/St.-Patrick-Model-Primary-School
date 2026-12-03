import connectDb from "../db/st_db.js";

// ========================================
// CREATE / MIGRATE TEACHERS TABLE
// ========================================

export const createTeachersTable = async () => {
    try {
        await connectDb.query(`
            CREATE TABLE IF NOT EXISTS teachers (
                id SERIAL PRIMARY KEY,
                full_name VARCHAR(300) NOT NULL,
                email VARCHAR(300) UNIQUE NOT NULL,
                password_hash TEXT NOT NULL,

                gender VARCHAR(10) NOT NULL
                    CHECK (gender IN ('Male', 'Female')),

                -- Temporary legacy fields.
                class_name TEXT[] NOT NULL DEFAULT '{}',
                subjects TEXT[] NOT NULL DEFAULT '{}',

                status VARCHAR(20) NOT NULL DEFAULT 'active'
                    CHECK (
                        status IN (
                            'active',
                            'suspended',
                            'retired',
                            'transferred'
                        )
                    ),

                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        await connectDb.query(`
            ALTER TABLE teachers
            ADD COLUMN IF NOT EXISTS class_name TEXT[] NOT NULL DEFAULT '{}'
        `);

        await connectDb.query(`
            ALTER TABLE teachers
            ADD COLUMN IF NOT EXISTS subjects TEXT[] NOT NULL DEFAULT '{}'
        `);

        // 'regular' for permanent staff, 'corper' for NYSC corps members.
        await connectDb.query(`
            ALTER TABLE teachers
            ADD COLUMN IF NOT EXISTS teacher_type VARCHAR(20) NOT NULL DEFAULT 'regular'
        `);

        // Short bio, used for corpers.
        await connectDb.query(`
            ALTER TABLE teachers
            ADD COLUMN IF NOT EXISTS bio TEXT
        `);

        await connectDb.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint
                    WHERE conname = 'teachers_teacher_type_check'
                ) THEN
                    ALTER TABLE teachers
                    ADD CONSTRAINT teachers_teacher_type_check
                    CHECK (teacher_type IN ('regular', 'corper'));
                END IF;
            END
            $$;
        `);

        console.log("Teachers table created/migrated successfully");

    } catch (error) {
        console.error("Error creating teachers table:", error);
        throw error;
    }
};


// ========================================
// HELPER: GET TEACHER WITH ACTIVE ASSIGNMENTS
// ========================================

const teacherSelect = `
    SELECT
        t.id,
        t.full_name,
        t.email,
        t.gender,
        t.teacher_type,
        t.bio,
        t.class_name,
        t.subjects,
        t.status,
        t.created_at,

        COALESCE(
            (
                SELECT json_agg(
                    json_build_object(
                        'class_subject_id', cs.id,
                        'class_id', c.id,
                        'class_name', c.class_name,
                        'subject_id', s.id,
                        'subject_name', s.subject_name
                    )
                    ORDER BY c.id, s.subject_name
                )
                FROM class_subjects cs
                JOIN classes c ON c.id = cs.class_id
                JOIN subjects s ON s.id = cs.subject_id
                WHERE cs.teacher_id = t.id
                  AND cs.is_active = TRUE
            ),
            '[]'::json
        ) AS class_assignments

    FROM teachers t
`;


// ========================================
// HELPER: SYNC LEGACY DISPLAY ARRAYS
// ========================================

const syncLegacyTeacherAssignments = async (client, teacherId) => {
    await client.query(`
        UPDATE teachers
        SET
            class_name = COALESCE(
                (
                    SELECT ARRAY_AGG(DISTINCT c.class_name)
                    FROM class_subjects cs
                    JOIN classes c ON c.id = cs.class_id
                    WHERE cs.teacher_id = $1
                      AND cs.is_active = TRUE
                ),
                '{}'
            ),

            subjects = COALESCE(
                (
                    SELECT ARRAY_AGG(DISTINCT s.subject_name)
                    FROM class_subjects cs
                    JOIN subjects s ON s.id = cs.subject_id
                    WHERE cs.teacher_id = $1
                      AND cs.is_active = TRUE
                ),
                '{}'
            )

        WHERE id = $1
    `, [teacherId]);
};


// ========================================
// HELPER: INSERT / REACTIVATE ASSIGNMENTS
// ========================================


const insertTeacherAssignments = async (
    client,
    teacherId,
    assignments
) => {
    for (const assignment of assignments) {
        for (const subjectId of assignment.subject_ids) {

            // First, check whether another teacher currently owns this assignment.
            const activeAssignment = await client.query(`
                SELECT id, teacher_id
                FROM class_subjects
                WHERE class_id = $1
                  AND subject_id = $2
                  AND is_active = TRUE
                FOR UPDATE
            `, [
                assignment.class_id,
                subjectId
            ]);

            if (activeAssignment.rowCount > 0) {
                if (
                    Number(activeAssignment.rows[0].teacher_id) !==
                    Number(teacherId)
                ) {
                    const error = new Error(
                        "This subject is already assigned to another teacher in this class."
                    );

                    error.statusCode = 409;
                    throw error;
                }

                // This teacher already has the active assignment.
                continue;
            }

            // No active assignment exists.
            // Check whether this same teacher has a historical record.
            const historicalAssignment = await client.query(`
                SELECT id
                FROM class_subjects
                WHERE class_id = $1
                  AND subject_id = $2
                  AND teacher_id = $3
                  AND is_active = FALSE
                ORDER BY id DESC
                LIMIT 1
                FOR UPDATE
            `, [
                assignment.class_id,
                subjectId,
                teacherId
            ]);

            if (historicalAssignment.rowCount > 0) {
                // Reactivate this teacher's previous assignment.
                await client.query(`
                    UPDATE class_subjects
                    SET is_active = TRUE
                    WHERE id = $1
                `, [historicalAssignment.rows[0].id]);

                continue;
            }

            // Otherwise, create a new assignment for this teacher.
            const inserted = await client.query(`
                INSERT INTO class_subjects (
                    class_name,
                    class_id,
                    subject_id,
                    teacher_id,
                    is_active
                )
                SELECT
                    c.class_name,
                    c.id,
                    s.id,
                    $3,
                    TRUE
                FROM classes c
                CROSS JOIN subjects s
                WHERE c.id = $1
                  AND s.id = $2
                RETURNING id
            `, [
                assignment.class_id,
                subjectId,
                teacherId
            ]);

            if (inserted.rowCount === 0) {
                const error = new Error(
                    `Invalid class ID or subject ID: ${assignment.class_id}/${subjectId}`
                );

                error.statusCode = 400;
                throw error;
            }
        }
    }
};



// ========================================
// REGISTER TEACHER
// ========================================

export const createTeachers = async (teacher) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        const {
            full_name,
            email,
            password_hash,
            gender,
            teacher_type,
            bio,
            class_assignments
        } = teacher;

        const result = await client.query(`
            INSERT INTO teachers (
                full_name,
                email,
                password_hash,
                gender,
                class_name,
                subjects,
                teacher_type,
                bio
            )
            VALUES ($1, $2, $3, $4, '{}', '{}', $5, $6)
            RETURNING id
        `, [
            full_name,
            email,
            password_hash,
            gender,
            teacher_type,
            bio ?? null
        ]);

        const teacherId = result.rows[0].id;

        await insertTeacherAssignments(
            client,
            teacherId,
            class_assignments
        );

        await syncLegacyTeacherAssignments(client, teacherId);

        const teacherResult = await client.query(`
            ${teacherSelect}
            WHERE t.id = $1
        `, [teacherId]);

        await client.query("COMMIT");

        return teacherResult.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            error.statusCode = 409;
            error.message =
                "This subject is already assigned to another teacher in the selected class.";
        }

        throw error;

    } finally {
        client.release();
    }
};


// ========================================
// GET ALL TEACHERS WITH PAGINATION
// ========================================

export const getAllTeachers = async (page = 1, limit = 20) => {
    const offset = (page - 1) * limit;

    const result = await connectDb.query(`
        ${teacherSelect}
        ORDER BY t.created_at DESC
        LIMIT $1 OFFSET $2
    `, [limit, offset]);

    return result.rows;
};


// ========================================
// COUNT TOTAL TEACHERS
// ========================================

export const countTotalTeachers = async () => {
    const result = await connectDb.query(`
        SELECT COUNT(*) AS total
        FROM teachers
    `);

    return Number(result.rows[0].total);
};


// ========================================
// GET TEACHER BY ID
// ========================================

export const getTeacherById = async (id) => {
    const result = await connectDb.query(`
        ${teacherSelect}
        WHERE t.id = $1
    `, [id]);

    return result.rows[0] ?? null;
};


// ========================================
// UPDATE TEACHER AND ASSIGNMENTS
// ========================================

export const updateTeacherById = async (id, teacher) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        const {
            full_name,
            email,
            gender,
            status,
            teacher_type,
            bio,
            class_assignments
        } = teacher;

        // bio is only changed when it is sent (including null to clear it).
        const updated = await client.query(`
            UPDATE teachers
            SET
                full_name = COALESCE($1, full_name),
                email = COALESCE($2, email),
                gender = COALESCE($3, gender),
                status = COALESCE($4, status),
                teacher_type = COALESCE($5, teacher_type),
                bio = CASE WHEN $6::boolean THEN $7 ELSE bio END
            WHERE id = $8
            RETURNING id
        `, [
            full_name ?? null,
            email ?? null,
            gender ?? null,
            status ?? null,
            teacher_type ?? null,
            bio !== undefined,
            bio ?? null,
            id
        ]);

        if (updated.rowCount === 0) {
            await client.query("ROLLBACK");
            return null;
        }

        if (class_assignments !== undefined) {

            // Build the selected class/subject pairs.
            const retainedPairs = [];

            for (const assignment of class_assignments) {
                for (const subjectId of assignment.subject_ids) {
                    retainedPairs.push({
                        class_id: Number(assignment.class_id),
                        subject_id: Number(subjectId)
                    });
                }
            }

            // Read only currently active assignments.
            const existingAssignments = await client.query(`
                SELECT
                    id,
                    class_id,
                    subject_id
                FROM class_subjects
                WHERE teacher_id = $1
                  AND is_active = TRUE
                FOR UPDATE
            `, [id]);

            // Deactivate assignments no longer selected.
            for (const existing of existingAssignments.rows) {

                const stillAssigned = retainedPairs.some(
                    item =>
                        item.class_id === Number(existing.class_id) &&
                        item.subject_id === Number(existing.subject_id)
                );

                if (!stillAssigned) {
                    await client.query(`
                        UPDATE class_subjects
                        SET is_active = FALSE
                        WHERE id = $1
                    `, [existing.id]);
                }
            }

            // Insert or reactivate selected assignments.
            await insertTeacherAssignments(
                client,
                id,
                class_assignments
            );

            await syncLegacyTeacherAssignments(client, id);
        }

        const result = await client.query(`
            ${teacherSelect}
            WHERE t.id = $1
        `, [id]);

        await client.query("COMMIT");

        return result.rows[0];

    } catch (error) {
        await client.query("ROLLBACK");

        if (error.code === "23505") {
            error.statusCode = 409;
            error.message =
                "This subject is already assigned to another teacher in the selected class.";
        }

        throw error;

    } finally {
        client.release();
    }
};


// ========================================
// DELETE TEACHER
// ========================================

export const deleteTeacherById = async (id) => {
    try {
        const result = await connectDb.query(`
            DELETE FROM teachers
            WHERE id = $1
            RETURNING
                id,
                full_name,
                email,
                gender,
                status,
                created_at
        `, [id]);

        return result.rows[0] ?? null;

    } catch (error) {

        // Preserve teachers referenced by historical assignments.
        if (error.code === "23503") {
            error.statusCode = 409;
            error.message =
                "This teacher cannot be deleted because historical records reference this account. Change the teacher's status instead.";
        }

        throw error;
    }
};


// ========================================
// TEACHER STATISTICS BY STATUS
// ========================================

export const getTeachersByStatus = async () => {
    const result = await connectDb.query(`
        SELECT status, COUNT(*) AS total
        FROM teachers
        GROUP BY status
        ORDER BY status
    `);

    return result.rows;
};


// ========================================
// TEACHER STATISTICS BY GENDER
// ========================================

export const getTeachersByGender = async () => {
    const result = await connectDb.query(`
        SELECT gender, COUNT(*) AS total
        FROM teachers
        GROUP BY gender
        ORDER BY gender
    `);

    return result.rows;
};


// ========================================
// TEACHER STATISTICS BY CLASS
// ========================================

export const getTeachersByClass = async () => {
    const result = await connectDb.query(`
        SELECT
            c.id AS class_id,
            c.class_name,
            COUNT(DISTINCT cs.teacher_id) AS total
        FROM class_subjects cs
        JOIN classes c ON c.id = cs.class_id
        WHERE cs.is_active = TRUE
        GROUP BY c.id, c.class_name
        ORDER BY c.id
    `);

    return result.rows;
};


// ========================================
// TEACHER STATISTICS BY SUBJECT
// ========================================

export const getTeachersBySubject = async () => {
    const result = await connectDb.query(`
        SELECT
            s.id AS subject_id,
            s.subject_name AS subject,
            COUNT(DISTINCT cs.teacher_id) AS total
        FROM class_subjects cs
        JOIN subjects s ON s.id = cs.subject_id
        WHERE cs.is_active = TRUE
        GROUP BY s.id, s.subject_name
        ORDER BY s.subject_name
    `);

    return result.rows;
};


// ========================================
// UPDATE TEACHER PASSWORD
// ========================================

export const updateTeacherPassword = async (id, password_hash) => {
    const result = await connectDb.query(`
        UPDATE teachers
        SET password_hash = $1
        WHERE id = $2
        RETURNING id, full_name, email
    `, [password_hash, id]);

    return result.rows[0] ?? null;
};


// ========================================
// FIND TEACHER BY EMAIL
// ========================================

export const findTeacherByEmail = async (email) => {
    const result = await connectDb.query(`
        ${teacherSelect.replace(
            "t.created_at,",
            "t.created_at, t.password_hash,"
        )}
        WHERE LOWER(t.email) = LOWER($1)
    `, [email]);

    return result.rows[0] ?? null;
};