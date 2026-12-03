import createError from "http-errors";

import {
    saveStudentReportComment
} from "../models/student_report_commentsModel.js";

export const saveStudentReportComment_handuller = async (comment) => {
    const {
        student_id,
        academic_period_id,
        teacher_id,
        teacher_comment
    } = comment;

    if (!student_id || !academic_period_id) {
        throw createError(
            400,
            "Student ID and academic period ID are required"
        );
    }

    if (!teacher_id) {
        throw createError(
            401,
            "Teacher authentication is required"
        );
    }

    if (
        typeof teacher_comment !== "string" ||
        !teacher_comment.trim()
    ) {
        throw createError(
            400,
            "Teacher comment is required"
        );
    }

    const savedComment = await saveStudentReportComment({
        student_id,
        academic_period_id,
        teacher_id,
        teacher_comment: teacher_comment.trim()
    });

    if (!savedComment) {
        throw createError(
            403,
            "You are not assigned to this student's class"
        );
    }

    return savedComment;
};