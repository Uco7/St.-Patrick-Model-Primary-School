import createError from "http-errors";

import {
    createStudentResult,
    deleteStudentResult,
    getClassSubjectResults,
    getStudentClassPosition,
    getStudentResultsByPeriod,
    submitStudentResultSubmission,
    updateStudentResult,
    createAdminStudentResult,
    withStudentResultTransaction
} from "../models/student_resultsModel.js";

import {
    createStudentResultSubmission,
    createAdminStudentResultSubmission,
    publishStudentResultSubmission
} from "../models/student_result_submissionsModel.js";

import {
    resubmitRejectedReportCard
} from "../models/student_result_publicationsModel.js";

import {
    getStudentReportComment
} from "../models/student_report_commentsModel.js";

import {
    getStudentAttendanceSummary
} from "../models/attendanceModel.js";

import {
    calculateGrade,
    formatClassPosition
} from "../utils/resultGrading.js";


const validatePositiveInteger = (value, fieldName) => {
    if (
        value === undefined ||
        value === null ||
        value === "" ||
        !Number.isInteger(Number(value)) ||
        Number(value) <= 0
    ) {
        throw createError(
            400,
            `${fieldName} must be a valid positive integer`
        );
    }

    return Number(value);
};


const validateScore = (value, fieldName, maximum) => {
    if (
        value === undefined ||
        value === null ||
        value === "" ||
        !Number.isFinite(Number(value)) ||
        Number(value) < 0 ||
        Number(value) > maximum
    ) {
        throw createError(
            400,
            `${fieldName} must be between 0 and ${maximum}`
        );
    }

    return Number(value);
};


/*
|--------------------------------------------------------------------------
| UPLOAD STUDENT RESULT - TEACHER
|--------------------------------------------------------------------------
*/
export const uploadStudentResult_handuller = async (result) => {
    const {
        student_id,
        class_subject_id,
        academic_period_id,
        teacher_id,
        ca_score,
        exam_score
    } = result;

    const studentId = validatePositiveInteger(student_id, "Student ID");
    const classSubjectId = validatePositiveInteger(
        class_subject_id,
        "Class subject ID"
    );
    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );
    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const caScore = validateScore(ca_score, "CA score", 40);
    const examScore = validateScore(
        exam_score,
        "Examination score",
        60
    );

    try {
        return await withStudentResultTransaction(async (client) => {
            const submission = await createStudentResultSubmission(
                {
                    class_subject_id: classSubjectId,
                    academic_period_id: academicPeriodId,
                    teacher_id: teacherId
                },
                client
            );

            if (!submission) {
                throw createError(
                    403,
                    "You are not assigned to this active subject, or this submission can no longer be edited"
                );
            }

            const resultData = await createStudentResult(
                {
                    student_id: studentId,
                    class_subject_id: classSubjectId,
                    academic_period_id: academicPeriodId,
                    teacher_id: teacherId,
                    ca_score: caScore,
                    exam_score: examScore
                },
                client
            );

            if (!resultData) {
                throw createError(
                    403,
                    "The student does not belong to this teacher's active class-subject assignment"
                );
            }

            return {
                ...resultData,
                submission_id: submission.id,
                submission_status: submission.status
            };
        });

    } catch (error) {
        if (error.code === "23505") {
            throw createError(
                409,
                "A result already exists for this student, subject and academic period. Use the update result operation instead."
            );
        }

        throw error;
    }
};


/*
|--------------------------------------------------------------------------
| GET STUDENT RESULTS BY ACADEMIC PERIOD
|--------------------------------------------------------------------------
*/
export const getStudentResultsByPeriod_handuller = async (
    student_id,
    academic_period_id
) => {
    const studentId = validatePositiveInteger(student_id, "Student ID");
    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );

    const results = await getStudentResultsByPeriod(
        studentId,
        academicPeriodId
    );

    if (results.length === 0) {
        throw createError(404, "Student or academic period not found");
    }

    const validResults = results.filter(
        (result) => result.id !== null
    );

    const student = {
        full_name: results[0].full_name,
        admission_number: results[0].admission_number,
        gender: results[0].gender,
        class_name: results[0].class_name
    };

    const gradedResults = validResults.map((result) => {
        const grading = calculateGrade(Number(result.total_score));

        return {
            ...result,
            grade: grading.grade,
            remark: grading.remark
        };
    });

    const total_obtained = gradedResults.reduce(
        (sum, result) => sum + Number(result.total_score),
        0
    );

    const total_subjects = gradedResults.length;
    const maximum_possible = total_subjects * 100;

    const average_score = total_subjects > 0
        ? Number((total_obtained / total_subjects).toFixed(2))
        : null;

    const overallGrading = average_score !== null
        ? calculateGrade(average_score)
        : null;

    const teacherComment = await getStudentReportComment(
        studentId,
        academicPeriodId
    );

    const attendanceSummary = await getStudentAttendanceSummary(
        studentId,
        academicPeriodId
    );

    const classPosition = await getStudentClassPosition(
        studentId,
        academicPeriodId
    );

    const position = classPosition?.class_position
        ? Number(classPosition.class_position)
        : null;

    const totalStudents = Number(
        classPosition?.total_students || 0
    );

    return {
        student,

        summary: {
            total_subjects,
            total_obtained,
            maximum_possible,
            average_score,

            overall_grade: overallGrading
                ? overallGrading.grade
                : null,

            overall_remark: overallGrading
                ? overallGrading.remark
                : "Results pending",

            class_position: position,
            total_students: totalStudents,

            position_description: position
                ? formatClassPosition(position, totalStudents)
                : total_subjects === 0
                    ? "Results pending"
                    : "Not ranked - incomplete results"
        },

        teacher_comment: teacherComment || null,

        subjects: gradedResults,

        attendance: attendanceSummary
    };
};


/*
|--------------------------------------------------------------------------
| UPDATE STUDENT RESULT - TEACHER
|--------------------------------------------------------------------------
*/
export const updateStudentResult_handuller = async (
    result_id,
    resultData,
    teacher_id
) => {
    const resultId = validatePositiveInteger(result_id, "Result ID");
    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const caScore = validateScore(
        resultData.ca_score,
        "CA score",
        40
    );

    const examScore = validateScore(
        resultData.exam_score,
        "Examination score",
        60
    );

    const updatedResult = await updateStudentResult({
        result_id: resultId,
        teacher_id: teacherId,
        ca_score: caScore,
        exam_score: examScore
    });

    if (!updatedResult) {
        throw createError(
            404,
            "Result not found or you are not authorized to update it"
        );
    }

    return updatedResult;
};


/*
|--------------------------------------------------------------------------
| DELETE STUDENT RESULT - TEACHER
|--------------------------------------------------------------------------
*/
export const deleteStudentResult_handuller = async (
    result_id,
    teacher_id
) => {
    const resultId = validatePositiveInteger(result_id, "Result ID");
    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const deletedResult = await deleteStudentResult(
        resultId,
        teacherId
    );

    if (!deletedResult) {
        throw createError(
            404,
            "Result not found or you are not authorized to delete it"
        );
    }

    return deletedResult;
};


/*
|--------------------------------------------------------------------------
| GET CLASS SUBJECT RESULTS - TEACHER
|--------------------------------------------------------------------------
*/
export const getClassSubjectResults_handuller = async (
    class_subject_id,
    academic_period_id,
    teacher_id
) => {
    const classSubjectId = validatePositiveInteger(
        class_subject_id,
        "Class subject ID"
    );

    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );

    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const results = await getClassSubjectResults(
        classSubjectId,
        academicPeriodId,
        teacherId
    );

    if (results.length === 0) {
        throw createError(
            404,
            "No students found, or you are not assigned to this class subject"
        );
    }

    return results;
};


/*
|--------------------------------------------------------------------------
| SUBMIT STUDENT RESULT SUBMISSION - TEACHER
|--------------------------------------------------------------------------
*/
export const submitStudentResultSubmission_handuller = async (
    class_subject_id,
    academic_period_id,
    teacher_id
) => {
    const classSubjectId = validatePositiveInteger(
        class_subject_id,
        "Class subject ID"
    );

    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );

    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const submission = await submitStudentResultSubmission({
        class_subject_id: classSubjectId,
        academic_period_id: academicPeriodId,
        teacher_id: teacherId
    });

    if (!submission) {
        throw createError(
            400,
            "Results cannot be submitted. Ensure all students have results and the submission is still editable."
        );
    }

    return submission;
};


/*
|--------------------------------------------------------------------------
| RESUBMIT A REJECTED REPORT CARD - TEACHER
|--------------------------------------------------------------------------
| After the admin rejects a student's report card, the teacher corrects
| their own subject scores and sends the report card back for review.
| The model checks that the decision is rejected, has not already been
| resubmitted, and that the teacher teaches in the student's class.
|--------------------------------------------------------------------------
*/
export const resubmitRejectedReportCard_handuller = async ({
    student_id,
    academic_period_id,
    teacher_id
}) => {
    const studentId = validatePositiveInteger(student_id, "Student ID");
    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );
    const teacherId = validatePositiveInteger(teacher_id, "Teacher ID");

    const decision = await resubmitRejectedReportCard({
        student_id: studentId,
        academic_period_id: academicPeriodId,
        teacher_id: teacherId
    });

    if (!decision) {
        throw createError(
            400,
            "This report card cannot be resubmitted. It must be rejected, not already resubmitted, and you must teach in this student's class."
        );
    }

    return decision;
};


/*
|--------------------------------------------------------------------------
| ADMIN UPLOAD STUDENT RESULTS
|--------------------------------------------------------------------------
| One student per request.
|
| The admin selects one student and uploads that student's
| results across multiple subjects.
|
| Each subject has one submission record for the whole class.
| That submission remains approved until an admin publishes it.
|
| Do not publish a subject until all students in that class
| have received their results for that subject.
|--------------------------------------------------------------------------
*/
export const adminUploadStudentResults_handuller = async (data) => {
    const {
        student_id,
        academic_period_id,
        admin_id,
        results
    } = data;

    const studentId = validatePositiveInteger(
        student_id,
        "Student ID"
    );

    const academicPeriodId = validatePositiveInteger(
        academic_period_id,
        "Academic period ID"
    );

    const adminId = validatePositiveInteger(
        admin_id,
        "Admin ID"
    );

    if (!Array.isArray(results) || results.length === 0) {
        throw createError(
            400,
            "At least one subject result is required"
        );
    }

    const subjectIds = new Set();

    const validatedResults = results.map((result) => {
        const classSubjectId = validatePositiveInteger(
            result.class_subject_id,
            "Class subject ID"
        );

        if (subjectIds.has(classSubjectId)) {
            throw createError(
                400,
                "Duplicate subject found in the submitted results"
            );
        }

        subjectIds.add(classSubjectId);

        return {
            class_subject_id: classSubjectId,
            ca_score: validateScore(
                result.ca_score,
                "CA score",
                40
            ),
            exam_score: validateScore(
                result.exam_score,
                "Examination score",
                60
            )
        };
    });

    try {
        return await withStudentResultTransaction(async (client) => {
            const uploadedResults = [];
            const submissions = [];

            for (const result of validatedResults) {
                const classSubjectId = result.class_subject_id;

                /*
                 * Create or reuse the admin-owned submission.
                 * The submission is approved, not published.
                 */
                const submission =
                    await createAdminStudentResultSubmission(
                        {
                            class_subject_id: classSubjectId,
                            academic_period_id: academicPeriodId,
                            admin_id: adminId
                        },
                        client
                    );

                if (!submission) {
                    throw createError(
                        409,
                        `Could not create or reuse the submission for class subject ${classSubjectId}. It may belong to a teacher submission or may already be published.`
                    );
                }

                submissions.push(submission);

                /*
                 * Insert this selected student's result only.
                 */
                const resultData = await createAdminStudentResult(
                    {
                        student_id: studentId,
                        class_subject_id: classSubjectId,
                        academic_period_id: academicPeriodId,
                        admin_id: adminId,
                        ca_score: result.ca_score,
                        exam_score: result.exam_score
                    },
                    client
                );

                if (!resultData) {
                    throw createError(
                        400,
                        `Could not upload the result for class subject ${classSubjectId}. Check that the subject belongs to the student's class and the admin submission is approved.`
                    );
                }

                uploadedResults.push(resultData);
            }

            return {
                message: "Student results uploaded successfully",
                student_id: studentId,
                academic_period_id: academicPeriodId,
                total_subjects: uploadedResults.length,
                results: uploadedResults,
                submissions
            };
        });

    } catch (error) {
        if (error.code === "23505") {
            throw createError(
                409,
                "A result already exists for this student, subject and academic period. Existing results were not overwritten."
            );
        }

        throw error;
    }
};


/*
|--------------------------------------------------------------------------
| PUBLISH ADMIN STUDENT RESULT SUBMISSION
|--------------------------------------------------------------------------
| Publishes one class-subject submission.
|
| This makes the uploaded results for that subject visible
| to students. Publish only after the class results are complete.
|--------------------------------------------------------------------------
*/
export const publishAdminStudentResultSubmission_handuller = async (
    submission_id,
    admin_id
) => {
    const submissionId = validatePositiveInteger(
        submission_id,
        "Submission ID"
    );

    const adminId = validatePositiveInteger(
        admin_id,
        "Admin ID"
    );

    const publishedSubmission = await publishStudentResultSubmission({
        submission_id: submissionId,
        admin_id: adminId
    });

    if (!publishedSubmission) {
        throw createError(
            400,
            "This submission could not be published. It may not be approved, or it may already have been published."
        );
    }

    return publishedSubmission;
};