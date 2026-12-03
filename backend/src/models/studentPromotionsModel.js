
import connectDb from "../db/st_db.js";


// ============================================
// 1. CREATE STUDENT PROMOTIONS TABLE
// ============================================

export const createStudentPromotionsTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS student_promotions (
            id SERIAL PRIMARY KEY,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            previous_class VARCHAR(100) NOT NULL,

            promoted_class VARCHAR(100) NOT NULL,

            academic_year VARCHAR(20) NOT NULL,

            approved_by INTEGER NOT NULL
                REFERENCES admin(id) ON DELETE RESTRICT,

            promoted_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            UNIQUE (student_id, academic_year)
        );
    `;

    await connectDb.query(query);

    console.log("Student promotions table created successfully");
};


// ============================================
// 2. GET STUDENT FOR PROMOTION
// ============================================

export const getStudentForPromotionModel = async (student_id) => {
    const query = `
        SELECT
            students.id,
            students.full_name,
            students.admission_number,
            students.class_name
        FROM students
        WHERE students.id = $1
    `;

    const result = await connectDb.query(query, [student_id]);

    return result.rows[0] || null;
};


// ============================================
// 3. CREATE STUDENT PROMOTION RECORD
// ============================================

export const createStudentPromotionModel = async (
    client,
    student_id,
    previous_class,
    promoted_class,
    academic_year,
    approved_by
) => {
    const query = `
        INSERT INTO student_promotions (
            student_id,
            previous_class,
            promoted_class,
            academic_year,
            approved_by
        )
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *
    `;

    const result = await client.query(query, [
        student_id,
        previous_class,
        promoted_class,
        academic_year,
        approved_by
    ]);

    return result.rows[0];
};


// ============================================
// 4. UPDATE STUDENT CLASS
// ============================================

export const updateStudentClassModel = async (
    client,
    student_id,
    promoted_class
) => {
    const query = `
        UPDATE students
        SET class_name = $1
        WHERE id = $2
        RETURNING
            id,
            full_name,
            admission_number,
            class_name
    `;

    const result = await client.query(query, [
        promoted_class,
        student_id
    ]);

    return result.rows[0] || null;
};


// ============================================
// 5. PROMOTE STUDENT (TRANSACTION)
// ============================================

export const promoteStudentModel = async ({
    student_id,
    previous_class,
    promoted_class,
    academic_year,
    approved_by
}) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        // Lock the student row to prevent simultaneous promotions.
        const studentQuery = `
            SELECT
                students.id,
                students.full_name,
                students.class_name
            FROM students
            WHERE students.id = $1
            FOR UPDATE
        `;

        const studentResult = await client.query(
            studentQuery,
            [student_id]
        );

        if (studentResult.rows.length === 0) {
            await client.query("ROLLBACK");
            return null;
        }

        const student = studentResult.rows[0];

        // Ensure the student's class has not changed since validation.
        if (student.class_name !== previous_class) {
            const error = new Error(
                "The student's class has changed. Please refresh and try again."
            );

            error.code = "STUDENT_CLASS_CHANGED";

            throw error;
        }

        // Save the promotion history.
        const promotion = await createStudentPromotionModel(
            client,
            student_id,
            previous_class,
            promoted_class,
            academic_year,
            approved_by
        );

        // Update the student's current class.
        const updatedStudent = await updateStudentClassModel(
            client,
            student_id,
            promoted_class
        );

        await client.query("COMMIT");

        return {
            promotion,
            student: updatedStudent
        };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};


// ============================================
// 6. GET STUDENTS ELIGIBLE FOR PROMOTION
// ============================================

export const getStudentsEligibleForPromotionModel = async (
    class_name,
    academic_year
) => {
    const query = `
        SELECT
            students.id,
            students.full_name,
            students.admission_number,
            students.gender,
            students.class_name
        FROM students
        WHERE students.class_name = $1
        AND NOT EXISTS (
            SELECT 1
            FROM student_promotions
            WHERE student_promotions.student_id = students.id
            AND student_promotions.academic_year = $2
        )
        ORDER BY students.full_name ASC
    `;

    const result = await connectDb.query(query, [
        class_name,
        academic_year
    ]);

    return result.rows;
};


export const promoteEntireClassModel = async ({
    class_name,
    promoted_class,
    academic_year,
    approved_by
}) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        // Lock all eligible students in the selected class.
        const studentsQuery = `
            SELECT
                students.id,
                students.full_name,
                students.class_name
            FROM students
            WHERE students.class_name = $1
            AND NOT EXISTS (
                SELECT 1
                FROM student_promotions
                WHERE student_promotions.student_id = students.id
                AND student_promotions.academic_year = $2
            )
            ORDER BY students.id
            FOR UPDATE
        `;

        const studentsResult = await client.query(
            studentsQuery,
            [class_name, academic_year]
        );

        const students = studentsResult.rows;

        if (students.length === 0) {
            await client.query("ROLLBACK");
            return [];
        }

        const promotedStudents = [];

        for (const student of students) {

            const promotion = await createStudentPromotionModel(
                client,
                student.id,
                student.class_name,
                promoted_class,
                academic_year,
                approved_by
            );

            const updatedStudent = await updateStudentClassModel(
                client,
                student.id,
                promoted_class
            );

            promotedStudents.push({
                promotion,
                student: updatedStudent
            });
        }

        await client.query("COMMIT");

        return promotedStudents;

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};



// ============================================
// 8. GET STUDENT PROMOTION HISTORY
// ============================================

export const getStudentPromotionHistoryModel = async (student_id) => {

    const query = `
        SELECT
            student_promotions.id,
            student_promotions.student_id,
            student_promotions.previous_class,
            student_promotions.promoted_class,
            student_promotions.academic_year,
            student_promotions.promoted_at,

            admin.full_name AS approved_by_name

        FROM student_promotions

        INNER JOIN admin
            ON admin.id = student_promotions.approved_by

        WHERE student_promotions.student_id = $1

        ORDER BY student_promotions.promoted_at DESC
    `;

    const result = await connectDb.query(query, [student_id]);

    return result.rows;
};
