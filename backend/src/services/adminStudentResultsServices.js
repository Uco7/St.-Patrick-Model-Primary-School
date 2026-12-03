import connectDb from "../../db/st_db.js";

export const adminUploadStudentResults = async ({
    class_subject_id,
    academic_period_id,
    admin_id,
    results
}) => {
    const client = await connectDb.connect();

    try {
        await client.query("BEGIN");

        // 1. Validate required fields
        if (!class_subject_id || !academic_period_id || !admin_id) {
            throw new Error(
                "Class subject, academic period and admin ID are required"
            );
        }

        if (!Array.isArray(results) || results.length === 0) {
            throw new Error("Please provide at least one student result");
        }

        // 2. Validate individual results
        const studentIds = [];

        for (const result of results) {
            const studentId = Number(result.student_id);
            const caScore = Number(result.ca_score);
            const examScore = Number(result.exam_score);

            if (!Number.isInteger(studentId) || studentId <= 0) {
                throw new Error("Invalid student ID");
            }

            if (!Number.isFinite(caScore) || caScore < 0 || caScore > 40) {
                throw new Error("CA score must be between 0 and 40");
            }

            if (
                !Number.isFinite(examScore) ||
                examScore < 0 ||
                examScore > 60
            ) {
                throw new Error("Exam score must be between 0 and 60");
            }

            studentIds.push(studentId);
        }

        // 3. Prevent duplicate students in the same upload
        if (new Set(studentIds).size !== studentIds.length) {
            throw new Error("A student appears more than once in this upload");
        }

        // 4. Get and lock the selected class subject
        const classSubjectResult = await client.query(
            `SELECT *
             FROM class_subjects
             WHERE id = $1
             FOR UPDATE`,
            [class_subject_id]
        );

        if (classSubjectResult.rows.length === 0) {
            throw new Error("Class subject not found");
        }

        const className = classSubjectResult.rows[0].class_name;

        // 5. Confirm every student belongs to the selected class
        const studentsResult = await client.query(
            `SELECT id
             FROM students
             WHERE id = ANY($1::INTEGER[])
             AND class_name = $2`,
            [studentIds, className]
        );

        if (studentsResult.rows.length !== studentIds.length) {
            throw new Error(
                "One or more students do not belong to the selected class"
            );
        }

        // 6. Check whether a submission already exists
        const existingSubmissionResult = await client.query(
            `SELECT *
             FROM student_result_submissions
             WHERE class_subject_id = $1
             AND academic_period_id = $2
             FOR UPDATE`,
            [class_subject_id, academic_period_id]
        );

        let submissionId;

        if (existingSubmissionResult.rows.length > 0) {
            const existingSubmission = existingSubmissionResult.rows[0];

            if (
                !["draft", "rejected"].includes(existingSubmission.status)
            ) {
                throw new Error(
                    "This result submission has already been submitted, approved or published"
                );
            }

            // Take over the draft/rejected submission as an admin upload
            const updatedSubmission = await client.query(
                `UPDATE student_result_submissions
                 SET teacher_id = NULL,
                     uploaded_by_admin_id = $1,
                     status = 'approved',
                     reviewed_by = $1,
                     reviewed_at = NOW(),
                     admin_comment = NULL,
                     updated_at = NOW()
                 WHERE id = $2
                 RETURNING id`,
                [admin_id, existingSubmission.id]
            );

            submissionId = updatedSubmission.rows[0].id;

        } else {
            // Create a new admin-owned submission
            const newSubmission = await client.query(
                `INSERT INTO student_result_submissions
                    (
                        class_subject_id,
                        academic_period_id,
                        teacher_id,
                        uploaded_by_admin_id,
                        status,
                        reviewed_by,
                        reviewed_at
                    )
                 VALUES ($1, $2, NULL, $3, 'approved', $3, NOW())
                 RETURNING id`,
                [class_subject_id, academic_period_id, admin_id]
            );

            submissionId = newSubmission.rows[0].id;
        }

        // 7. Save each student's result
        for (const result of results) {
            await client.query(
                `INSERT INTO student_results
                    (
                        student_id,
                        class_subject_id,
                        academic_period_id,
                        teacher_id,
                        uploaded_by_admin_id,
                        ca_score,
                        exam_score
                    )
                 VALUES ($1, $2, $3, NULL, $4, $5, $6)

                 ON CONFLICT
                    (student_id, class_subject_id, academic_period_id)

                 DO UPDATE SET
                    teacher_id = NULL,
                    uploaded_by_admin_id = EXCLUDED.uploaded_by_admin_id,
                    ca_score = EXCLUDED.ca_score,
                    exam_score = EXCLUDED.exam_score,
                    updated_at = NOW()`,
                [
                    result.student_id,
                    class_subject_id,
                    academic_period_id,
                    admin_id,
                    result.ca_score,
                    result.exam_score
                ]
            );
        }

        await client.query("COMMIT");

        return {
            success: true,
            message: "Student results uploaded successfully",
            submission_id: submissionId,
            total_students: results.length
        };

    } catch (error) {
        await client.query("ROLLBACK");
        throw error;

    } finally {
        client.release();
    }
};