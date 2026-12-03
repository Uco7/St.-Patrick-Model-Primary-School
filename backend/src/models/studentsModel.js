
import connectDb from "../db/st_db.js";

const createStudentsModels = async () => {

    const studentsSequenceQuery = `
        CREATE SEQUENCE IF NOT EXISTS students_admission_seq
        START WITH 1;
    `;

    const studentTableQuery = `
        CREATE TABLE IF NOT EXISTS students (
            id SERIAL PRIMARY KEY,

            admission_number VARCHAR(30) UNIQUE NOT NULL DEFAULT (
                'SPM-' ||
                TO_CHAR(CURRENT_DATE, 'YYYY') ||
                '-' ||
                LPAD(NEXTVAL('students_admission_seq')::TEXT, 2, '0')
            ),

            full_name VARCHAR(250) NOT NULL,
            gender VARCHAR(10) NOT NULL,
            date_of_birth DATE,
            class_name VARCHAR(50) NOT NULL,

            class_id INTEGER REFERENCES classes(id)
                ON DELETE RESTRICT,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
        );
    `;

    const addClassIdColumnQuery = `
        ALTER TABLE students
        ADD COLUMN IF NOT EXISTS class_id INTEGER
        REFERENCES classes(id) ON DELETE RESTRICT;
    `;

    try {

        await connectDb.query(studentsSequenceQuery);

        await connectDb.query(studentTableQuery);

        await connectDb.query(addClassIdColumnQuery);

        console.log("Students table created successfully");

    } catch (error) {

        console.log("Error creating students table", error);

        throw error;
    }
};


// ========================================
// CREATE STUDENT
// ========================================

export const createStudents = async ({
    full_name,
    class_id,
    date_of_birth,
    gender
}) => {

    const query = `
        INSERT INTO students (
            full_name,
            class_id,
            class_name,
            date_of_birth,
            gender
        )

        SELECT
            $1,
            classes.id,
            classes.class_name,
            $3,
            $4

        FROM classes

        WHERE classes.id = $2

        RETURNING *;
    `;

    const values = [
        full_name,
        class_id,
        date_of_birth ?? null,
        gender
    ];

    const result = await connectDb.query(query, values);

    return result.rows[0] ?? null;
};


// ========================================
// GET ALL STUDENTS
// ========================================

export const getAllStudents = async (limit, offset) => {

    const query = `
        SELECT
            students.id,
            students.full_name,
            COALESCE(classes.class_name, students.class_name) AS class_name,
            students.class_id,
            students.date_of_birth,
            students.admission_number,
            students.created_at,
            students.gender

        FROM students

        LEFT JOIN classes
            ON students.class_id = classes.id

        ORDER BY students.id ASC

        LIMIT $1 OFFSET $2;
    `;

    const result = await connectDb.query(query, [limit, offset]);

    return result.rows;
};


// ========================================
// GET STUDENT BY ID
// ========================================

export const getStudentById = async (id) => {

    const query = `
        SELECT
            students.id,
            students.full_name,
            COALESCE(classes.class_name, students.class_name) AS class_name,
            students.class_id,
            students.date_of_birth,
            students.admission_number,
            students.created_at,
            students.gender

        FROM students

        LEFT JOIN classes
            ON students.class_id = classes.id

        WHERE students.id = $1;
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};


// ========================================
// COUNT TOTAL STUDENTS
// ========================================

export const countTotalStudents = async () => {

    const query = `
        SELECT COUNT(*) AS total
        FROM students;
    `;

    const result = await connectDb.query(query);

    return Number(result.rows[0].total);
};


// ========================================
// UPDATE STUDENT
// ========================================

export const updateStudent = async (
    id,
    {
        full_name,
        class_id,
        date_of_birth,
        gender
    }
) => {

    const query = `
        UPDATE students

        SET
            full_name = $1,
            class_id = classes.id,
            class_name = classes.class_name,
            date_of_birth = $3,
            gender = $4

        FROM classes

        WHERE students.id = $5
        AND classes.id = $2

        RETURNING students.*;
    `;

    const values = [
        full_name,
        class_id,
        date_of_birth ?? null,
        gender,
        id
    ];

    const result = await connectDb.query(query, values);

    return result.rows[0] ?? null;
};


// ========================================
// DELETE STUDENT
// ========================================

export const deleteStudent = async (id) => {

    const query = `
        DELETE FROM students

        WHERE id = $1

        RETURNING *;
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};


// ========================================
// STUDENT STATISTICS
// ========================================

export const getStudentStatistics = async () => {

    const query = `
        SELECT
            COUNT(*) AS total_students

        FROM students;
    `;

    const result = await connectDb.query(query);

    return result.rows[0] ?? null;
};


// ========================================
// STUDENTS BY CLASS STATISTICS
// ========================================

export const getStudentsByClassStatistics = async () => {

    const query = `
        SELECT
            COALESCE(classes.class_name, students.class_name) AS class_name,
            COUNT(*) AS total_students_in_class

        FROM students

        LEFT JOIN classes
            ON students.class_id = classes.id

        GROUP BY
            COALESCE(classes.class_name, students.class_name)

        ORDER BY class_name ASC;
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// STUDENT GENDER STATISTICS
// ========================================

export const getStudentGenderStatistics = async () => {

    const query = `
        SELECT
            gender,
            COUNT(*) AS total_students_by_gender

        FROM students

        GROUP BY gender

        ORDER BY gender ASC;
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// MONTHLY REGISTERED STUDENTS
// ========================================

export const getMonthlyRegisteredStudentStatistics = async () => {

    const query = `
        SELECT
            TO_CHAR(
                DATE_TRUNC('month', created_at),
                'YYYY-MM'
            ) AS month,

            COUNT(*) AS total_students_registered_per_month

        FROM students

        WHERE created_at >= CURRENT_DATE - INTERVAL '11 months'

        GROUP BY DATE_TRUNC('month', created_at)

        ORDER BY DATE_TRUNC('month', created_at) ASC;
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// STUDENT AGE STATISTICS
// ========================================

export const getStudentAgeStatistics = async () => {

    const query = `
        SELECT
            CASE
                WHEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))
                    BETWEEN 3 AND 5
                    THEN '3-5 years'

                WHEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))
                    BETWEEN 6 AND 8
                    THEN '6-8 years'

                WHEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))
                    BETWEEN 9 AND 11
                    THEN '9-11 years'

                WHEN EXTRACT(YEAR FROM AGE(CURRENT_DATE, date_of_birth))
                    BETWEEN 12 AND 14
                    THEN '12-14 years'

                ELSE 'Other'

            END AS age_group,

            COUNT(*) AS total_students

        FROM students

        WHERE date_of_birth IS NOT NULL

        GROUP BY age_group

        ORDER BY age_group ASC;
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// RECENTLY REGISTERED STUDENTS
// ========================================

export const getRecentRegisteredStudents = async () => {

    const query = `
        SELECT
            students.id,
            students.admission_number,
            students.full_name,
            COALESCE(classes.class_name, students.class_name) AS class_name,
            students.class_id,
            students.created_at

        FROM students

        LEFT JOIN classes
            ON students.class_id = classes.id

        ORDER BY students.created_at DESC

        LIMIT 5;
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// GET STUDENTS BY CLASS
// ========================================


// ========================================
// GET STUDENTS BY CLASS IDs
// ========================================

export const getStudentsByClass = async (
    class_ids,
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
            classes.class_name,
            students.class_id,
            students.created_at

        FROM students

        INNER JOIN classes
            ON students.class_id = classes.id

        WHERE students.class_id = ANY($1::INTEGER[])

        ORDER BY
            classes.class_name ASC,
            students.full_name ASC

        LIMIT $2 OFFSET $3;
    `;

    const result = await connectDb.query(query, [
        class_ids,
        limit,
        offset
    ]);

    return result.rows;
};


// ========================================
// COUNT STUDENTS BY CLASS IDs
// ========================================

export const countStudentsByClass = async (class_ids) => {

    const query = `
        SELECT COUNT(*) AS total

        FROM students

        WHERE class_id = ANY($1::INTEGER[]);
    `;

    const result = await connectDb.query(query, [class_ids]);

    return Number(result.rows[0].total);
};


// ========================================
// GET STUDENT BY ADMISSION NUMBER
// ========================================

export const getStudentByAdmissionNumberModel = async (
    admission_number
) => {

    const query = `
        SELECT
            students.id,
            students.admission_number,
            students.full_name,
            students.gender,
            students.date_of_birth,
            COALESCE(classes.class_name, students.class_name) AS class_name,
            students.class_id,
            students.created_at

        FROM students

        LEFT JOIN classes
            ON students.class_id = classes.id

        WHERE students.admission_number = $1;
    `;

    const result = await connectDb.query(query, [
        admission_number
    ]);

    return result.rows[0] ?? null;
};


export default createStudentsModels;
