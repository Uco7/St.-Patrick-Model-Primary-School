
import connectDb from "../db/st_db.js";

// ========================================
// CREATE CLASSES TABLE
// ========================================

const createClassesTable = async () => {
    const query = `
        CREATE TABLE IF NOT EXISTS classes (
            id SERIAL PRIMARY KEY,

            class_level VARCHAR(50) NOT NULL,

            arm VARCHAR(5) NOT NULL
                CHECK (arm IN ('A', 'B', 'C')),

            class_name VARCHAR(100) NOT NULL UNIQUE,

            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            UNIQUE (class_level, arm)
        )
    `;

    try {
        await connectDb.query(query);

        console.log("Classes table created successfully");

    } catch (error) {
        console.log("Error creating classes table:", error);
        throw error;
    }
};


// ========================================
// INSERT SCHOOL CLASSES
// ========================================

export const createSchoolClasses = async () => {

    const classes = [
        ["ECC", "A", "ECC A"],
        ["ECC", "B", "ECC B"],
        ["ECC", "C", "ECC C"],

        ["Primary 1", "A", "Primary 1 A"],
        ["Primary 1", "B", "Primary 1 B"],
        ["Primary 1", "C", "Primary 1 C"],

        ["Primary 2", "A", "Primary 2 A"],
        ["Primary 2", "B", "Primary 2 B"],
        ["Primary 2", "C", "Primary 2 C"],

        ["Primary 3", "A", "Primary 3 A"],
        ["Primary 3", "B", "Primary 3 B"],
        ["Primary 3", "C", "Primary 3 C"],

        ["Primary 4", "A", "Primary 4 A"],
        ["Primary 4", "B", "Primary 4 B"],
        ["Primary 4", "C", "Primary 4 C"],

        ["Primary 5", "A", "Primary 5 A"],
        ["Primary 5", "B", "Primary 5 B"],
        ["Primary 5", "C", "Primary 5 C"],

        ["Primary 6", "A", "Primary 6 A"],
        ["Primary 6", "B", "Primary 6 B"],
        ["Primary 6", "C", "Primary 6 C"]
    ];

    const query = `
        INSERT INTO classes (
            class_level,
            arm,
            class_name
        )
        VALUES ($1, $2, $3)
        ON CONFLICT (class_name)
        DO NOTHING
    `;

    try {
        for (const schoolClass of classes) {
            await connectDb.query(query, schoolClass);
        }

        console.log("School classes inserted successfully");

    } catch (error) {
        console.log("Error inserting school classes:", error);
        throw error;
    }
};


// ========================================
// GET ALL CLASSES
// ========================================

export const getAllClasses = async () => {

    const query = `
        SELECT
            id,
            class_level,
            arm,
            class_name,
            created_at
        FROM classes
        ORDER BY
            CASE
                WHEN class_level = 'ECC' THEN 0
                ELSE CAST(
                    REPLACE(class_level, 'Primary ', '') AS INTEGER
                )
            END,
            arm ASC
    `;

    const result = await connectDb.query(query);

    return result.rows;
};


// ========================================
// GET CLASS BY ID
// ========================================

export const getClassById = async (id) => {

    const query = `
        SELECT
            id,
            class_level,
            arm,
            class_name
        FROM classes
        WHERE id = $1
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};


export {
    createClassesTable
};
