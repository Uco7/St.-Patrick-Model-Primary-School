
import connectDb from "../db/st_db.js";

const schoolSubjects = [
    "Mathematics",
    "English Language",
    "Basic Science",
    "Basic Technology",
    "Social Studies",
    "Civic Education",
    "Computer Studies",
    "Physical and Health Education",
    "Christian Religious Studies",
    "Islamic Religious Studies",
    "Agricultural Science",
    "Creative Arts",
    "Literacy",
    "Numeracy",
    "Quantitative Reasoning",
    "Verbal Reasoning",
    "Efik"
];

export const createSubjectsTable = async () => {
    try {
        const createTableQuery = `
            CREATE TABLE IF NOT EXISTS subjects (
                id SERIAL PRIMARY KEY,
                subject_name VARCHAR(100) NOT NULL UNIQUE,
                subject_code VARCHAR(20) UNIQUE,
                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `;

        await connectDb.query(createTableQuery);

        // Insert subjects without creating duplicates.
        for (const subject of schoolSubjects) {
            await connectDb.query(
                `
                INSERT INTO subjects (subject_name)
                VALUES ($1)
                ON CONFLICT (subject_name) DO NOTHING
                `,
                [subject]
            );
        }

        console.log("Subjects table created and initialized successfully");

    } catch (error) {
        console.error("Error creating subjects table:", error);
        throw error;
    }
};

export const getAllSubjects = async () => {
    const query = `
        SELECT id, subject_name, subject_code, created_at
        FROM subjects
        ORDER BY subject_name ASC
    `;

    const result = await connectDb.query(query);

    return result.rows;
};

export const getSubjectById = async (id) => {
    const query = `
        SELECT id, subject_name, subject_code
        FROM subjects
        WHERE id = $1
    `;

    const result = await connectDb.query(query, [id]);

    return result.rows[0] ?? null;
};
