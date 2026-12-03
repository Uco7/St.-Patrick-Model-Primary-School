
import connectDb from "../db/st_db.js";

export const createAcademicPeriodsTable = async () => {
    const createTableQuery = `
        CREATE TABLE IF NOT EXISTS academic_periods (
            id SERIAL PRIMARY KEY,
            academic_year VARCHAR(20) NOT NULL,
            term VARCHAR(20) NOT NULL
                CHECK (term IN ('First Term', 'Second Term', 'Third Term')),
            start_date DATE NOT NULL,
            end_date DATE NOT NULL,
            is_active BOOLEAN NOT NULL DEFAULT FALSE,
            created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

            CONSTRAINT academic_period_dates_check
                CHECK (end_date >= start_date),

            UNIQUE (academic_year, term)
        );
    `;

    try {
        await connectDb.query(createTableQuery);

        // Ensure existing tables also have the date validation constraint.
        await connectDb.query(`
            DO $$
            BEGIN
                IF NOT EXISTS (
                    SELECT 1
                    FROM pg_constraint
                    WHERE conname = 'academic_period_dates_check'
                      AND conrelid = 'academic_periods'::regclass
                ) THEN
                    ALTER TABLE academic_periods
                    ADD CONSTRAINT academic_period_dates_check
                    CHECK (end_date >= start_date);
                END IF;
            END
            $$;
        `);

        // Only one academic period can be active at a time.
        await connectDb.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            unique_active_academic_period
            ON academic_periods (is_active)
            WHERE is_active = TRUE;
        `);

        console.log("Academic periods table created successfully.");
    } catch (error) {
        console.error("Error creating academic periods table:", error.message);
        throw error;
    }
};
