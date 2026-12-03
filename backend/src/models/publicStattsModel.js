import connectDb from "../db/st_db.js";

/*
|--------------------------------------------------------------------------
| PUBLIC SCHOOL STATISTICS
|--------------------------------------------------------------------------
| Figures for the public landing page. Only counts and a corper's name,
| bio and registration date are returned. No emails, ids or passwords.
|
| - Only active teachers are counted.
| - A teacher who teaches in several classes is counted once in each class.
| - Maths and English teachers are found by subject name
|   (names containing "math" or "english", any capitalisation).
|--------------------------------------------------------------------------
*/

export const getPublicSchoolStats = async () => {
    const [totals, classes, corpers] = await Promise.all([
        connectDb.query(`
            SELECT
                (
                    SELECT COUNT(*)::int
                    FROM teachers
                    WHERE status = 'active'
                ) AS total_teachers,

                (
                    SELECT COUNT(*)::int
                    FROM students
                ) AS total_students,

                (
                    SELECT COUNT(*)::int
                    FROM teachers
                    WHERE status = 'active'
                    AND teacher_type = 'corper'
                ) AS total_corpers
        `),

        connectDb.query(`
            SELECT
                c.id AS class_id,
                c.class_name,

                (
                    SELECT COUNT(*)::int
                    FROM students st
                    WHERE st.class_id = c.id
                ) AS total_students,

                COUNT(DISTINCT t.id)::int AS total_teachers,

                COUNT(DISTINCT t.id) FILTER (
                    WHERE s.subject_name ILIKE '%math%'
                )::int AS maths_teachers,

                COUNT(DISTINCT t.id) FILTER (
                    WHERE s.subject_name ILIKE '%english%'
                )::int AS english_teachers

            FROM classes c

            LEFT JOIN class_subjects cs
                ON cs.class_id = c.id
                AND cs.is_active = TRUE

            LEFT JOIN teachers t
                ON t.id = cs.teacher_id
                AND t.status = 'active'

            LEFT JOIN subjects s
                ON s.id = cs.subject_id

            GROUP BY c.id, c.class_name

            ORDER BY c.id ASC
        `),

        connectDb.query(`
            SELECT
                full_name,
                bio,
                created_at

            FROM teachers

            WHERE status = 'active'
            AND teacher_type = 'corper'

            ORDER BY created_at DESC
        `)
    ]);

    return {
        ...totals.rows[0],
        classes: classes.rows,
        corpers: corpers.rows
    };
};