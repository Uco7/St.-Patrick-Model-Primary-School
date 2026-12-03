
import connectDb from "../db/st_db.js";

// ========================================
// CREATE / MIGRATE CLASS SUBJECTS TABLE
// ========================================

export const createClassSubjectsTable = async () => {
    try {
        await connectDb.query(`
            CREATE TABLE IF NOT EXISTS class_subjects (
                id SERIAL PRIMARY KEY,

                class_name VARCHAR(100) NOT NULL,

                class_id INTEGER
                    REFERENCES classes(id) ON DELETE RESTRICT,

                subject_id INTEGER NOT NULL
                    REFERENCES subjects(id) ON DELETE RESTRICT,

                teacher_id INTEGER NOT NULL
                    REFERENCES teachers(id) ON DELETE RESTRICT,

                is_active BOOLEAN NOT NULL DEFAULT TRUE,

                created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);

        // Ensure relational class ID exists on older installations.
        await connectDb.query(`
            ALTER TABLE class_subjects
            ADD COLUMN IF NOT EXISTS class_id INTEGER
                REFERENCES classes(id) ON DELETE RESTRICT
        `);

        // Add assignment activation status.
        await connectDb.query(`
            ALTER TABLE class_subjects
            ADD COLUMN IF NOT EXISTS is_active BOOLEAN NOT NULL DEFAULT TRUE
        `);

        // Migrate only exact class-name matches.
        // Ambiguous legacy names remain unassigned.
        await connectDb.query(`
            UPDATE class_subjects AS cs
            SET class_id = c.id
            FROM classes AS c
            WHERE cs.class_id IS NULL
              AND LOWER(TRIM(cs.class_name)) =
                  LOWER(TRIM(c.class_name))
        `);

        // Remove the old unique constraint on class_name + subject_id.
        // It would prevent a new assignment after an old one is deactivated.
        await connectDb.query(`
            ALTER TABLE class_subjects
            DROP CONSTRAINT IF EXISTS class_subjects_class_name_subject_id_key
        `);

        // Replace the old unique index with an active-assignment index.
        await connectDb.query(`
            DROP INDEX IF EXISTS unique_class_subject_assignment
        `);

        await connectDb.query(`
            CREATE UNIQUE INDEX IF NOT EXISTS
            unique_active_class_subject_assignment
            ON class_subjects (class_id, subject_id)
            WHERE class_id IS NOT NULL
              AND is_active = TRUE
        `);

        console.log(
            "Class subjects table migrated successfully with assignment history protection"
        );

    } catch (error) {
        console.error(
            "Error creating/migrating class subjects table:",
            error
        );

        throw error;
    }
};
