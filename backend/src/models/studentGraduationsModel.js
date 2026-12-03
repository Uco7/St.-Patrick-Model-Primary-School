
import connectDb from "../db/st_db.js";


// ============================================
// 1. CREATE STUDENT GRADUATIONS TABLE
// ============================================

export const createStudentGraduationsTable = async () => {

    const query = `
        CREATE TABLE IF NOT EXISTS student_graduations (

            id SERIAL PRIMARY KEY,

            student_id INTEGER NOT NULL
                REFERENCES students(id) ON DELETE RESTRICT,

            previous_class VARCHAR(100) NOT NULL,

            academic_year VARCHAR(20) NOT NULL,

            graduation_date DATE NOT NULL,

            approved_by INTEGER NOT NULL
                REFERENCES admin(id) ON DELETE RESTRICT,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            UNIQUE (student_id, academic_year)
        );
    `;

    await connectDb.query(query);

    console.log("Student graduations table created successfully");
};




 
// ============================================
// 2. GET STUDENTS ELIGIBLE FOR GRADUATION
// ============================================

export const getStudentsEligibleForGraduationModel = async (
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

        WHERE students.class_name = 'Primary 6'

        AND NOT EXISTS (
            SELECT 1
            FROM student_graduations
            WHERE student_graduations.student_id = students.id
            AND student_graduations.academic_year = $1
        )

        ORDER BY students.full_name ASC
    `;

    const result = await connectDb.query(query, [
        academic_year
    ]);

    return result.rows;
};

 
// ============================================
// 3. GET STUDENT FOR GRADUATION
// ============================================

export const getStudentForGraduationModel = async (student_id) => {

    const query = `
        SELECT
            students.id,
            students.full_name,
            students.admission_number,
            students.gender,
            students.class_name

        FROM students

        WHERE students.id = $1
    `;

    const result = await connectDb.query(query, [
        student_id
    ]);

    return result.rows[0] || null;
};

 
// ============================================
// 4. CREATE STUDENT GRADUATION RECORD
// ============================================

export const createStudentGraduationModel = async (
    client,
    student_id,
    previous_class,
    academic_year,
    graduation_date,
    approved_by
) => {

    const query = `
        INSERT INTO student_graduations (
            student_id,
            previous_class,
            academic_year,
            graduation_date,
            approved_by
        )

        VALUES ($1, $2, $3, $4, $5)

        RETURNING *
    `;

    const result = await client.query(query, [
        student_id,
        previous_class,
        academic_year,
        graduation_date,
        approved_by
    ]);

    return result.rows[0];
};

 
// ============================================
// 5. GRADUATE STUDENT (TRANSACTION)
// ============================================

export const graduateStudentModel = async ({
    student_id,
    academic_year,
    graduation_date,
    approved_by
}) => {

    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        // Lock the student record during graduation.
        const studentQuery = `
            SELECT
                students.id,
                students.full_name,
                students.admission_number,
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

        // Only Primary 6 students can graduate.
        if (student.class_name !== "Primary 6") {
            const error = new Error(
                "Only Primary 6 students can graduate"
            );

            error.code = "STUDENT_NOT_ELIGIBLE";
            throw error;
        }

        // Check whether the student has already graduated.
        const existingGraduationQuery = `
            SELECT id
            FROM student_graduations
            WHERE student_id = $1
            AND academic_year = $2
        `;

        const existingGraduation = await client.query(
            existingGraduationQuery,
            [student_id, academic_year]
        );

        if (existingGraduation.rows.length > 0) {
            const error = new Error(
                "This student has already graduated in this academic year"
            );

            error.code = "STUDENT_ALREADY_GRADUATED";
            throw error;
        }

        // Save the graduation history.
        const graduation = await createStudentGraduationModel(
            client,
            student_id,
            student.class_name,
            academic_year,
            graduation_date,
            approved_by
        );

        await client.query("COMMIT");

        return {
            graduation,
            student
        };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};



 
// ============================================
// 6. GET STUDENT GRADUATION HISTORY
// ============================================

export const getStudentGraduationHistoryModel = async (student_id) => {

    const query = `
        SELECT
            student_graduations.id,
            student_graduations.student_id,
            student_graduations.previous_class,
            student_graduations.academic_year,
            student_graduations.graduation_date,
            student_graduations.created_at,

            students.full_name,
            students.admission_number,

            admin.full_name AS approved_by_name

        FROM student_graduations

        INNER JOIN students
            ON students.id = student_graduations.student_id

        INNER JOIN admin
            ON admin.id = student_graduations.approved_by

        WHERE student_graduations.student_id = $1

        ORDER BY student_graduations.graduation_date DESC
    `;

    const result = await connectDb.query(query, [student_id]);

    return result.rows;
};


