import { saveStudentReportComment_handuller } from "../services/student_report_commentsServices.js";

import {
    getTeacherApprovedSubmissions_handuller,
    getTeacherClassApprovedResults_handuller,
    getTeacherClassResultsOverview_handuller,
    getTeacherRejectedSubmissions_handuller,
    getTeacherSubmissionDetail_handuller,
    getTeacherSubmissions_handuller,
    getTeacherSubmittedSubmissions_handuller
} from "../services/student_result_submissionsServices.js";

import {
    deleteStudentResult_handuller,
    getClassSubjectResults_handuller,
    resubmitRejectedReportCard_handuller,
    submitStudentResultSubmission_handuller,
    updateStudentResult_handuller,
    uploadStudentResult_handuller
} from "../services/student_resultsServices.js";

import {
    getStudentsByTeacherClass_handuller
} from "../services/studentsServices.js";

import {
    getAllAcademicPeriods_handuller
} from "../services/adminService.js";

import {
    deleteTeacherById_handuller,
    getAllTeachers_handuller,
    getTeacherById_handuller,
    getTeachersByClass_handuller,
    getTeachersByGender_handuller,
    getTeachersByStatus_handuller,
    getTeachersBySubject_handuller,
    getTeachersOverview_handuller,
    registerTeacher_handuller,
    teacherLogin_handuller,
    updateTeacherById_handuller,
    updateTeacherPassword_handuller
} from "../services/teachersServices.js";


// ========================================
// REGISTER TEACHER
// ========================================

export const registerTeacherCont = async (req, res, next) => {
    try {
        const teacher = await registerTeacher_handuller(req.body);

        return res.status(201).json({
            status: true,
            message: "Teacher registered successfully",
            data: teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET ALL TEACHERS
// ========================================

export const getAllTeachersCont = async (req, res, next) => {
    try {
        const { page = 1, limit = 20 } = req.query;

        const teachers = await getAllTeachers_handuller(
            page,
            limit
        );

        return res.status(200).json({
            status: true,
            message: "Teachers retrieved successfully",
            data: teachers
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET TEACHER BY ID
// ========================================

export const getTeacherByIdCont = async (req, res, next) => {
    try {
        const teacher = await getTeacherById_handuller(
            req.params.id
        );

        return res.status(200).json({
            status: true,
            message: "Teacher retrieved successfully",
            data: teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// UPDATE TEACHER
// ========================================

export const updateTeacherCont = async (req, res, next) => {
    try {
        const teacher = await updateTeacherById_handuller(
            req.params.id,
            req.body
        );

        return res.status(200).json({
            status: true,
            message: "Teacher updated successfully",
            data: teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// DELETE TEACHER
// ========================================

export const deleteTeacherCont = async (req, res, next) => {
    try {
        const teacher = await deleteTeacherById_handuller(
            req.params.id
        );

        return res.status(200).json({
            status: true,
            message: "Teacher deleted successfully",
            data: teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHERS BY STATUS
// ========================================

export const getTeachersByStatusCont = async (req, res, next) => {
    try {
        const statistics = await getTeachersByStatus_handuller();

        return res.status(200).json({
            status: true,
            message: "Teacher statistics retrieved successfully",
            data: statistics
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHERS BY GENDER
// ========================================

export const getTeachersByGenderCont = async (req, res, next) => {
    try {
        const statistics = await getTeachersByGender_handuller();

        return res.status(200).json({
            status: true,
            message: "Teacher gender statistics retrieved successfully",
            data: statistics
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHERS BY CLASS
// ========================================

export const getTeachersByClassCont = async (req, res, next) => {
    try {
        const statistics = await getTeachersByClass_handuller();

        return res.status(200).json({
            status: true,
            message: "Teacher class statistics retrieved successfully",
            data: statistics
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHERS BY SUBJECT
// ========================================

export const getTeachersBySubjectCont = async (req, res, next) => {
    try {
        const statistics = await getTeachersBySubject_handuller();

        return res.status(200).json({
            status: true,
            message: "Teacher subject statistics retrieved successfully",
            data: statistics
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHERS DASHBOARD OVERVIEW
// ========================================

export const getTeachersOverviewCont = async (req, res, next) => {
    try {
        const overview = await getTeachersOverview_handuller();

        return res.status(200).json({
            status: true,
            message: "Teacher dashboard overview retrieved successfully",
            data: overview
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// UPDATE TEACHER PASSWORD
// ========================================

export const updateTeacherPasswordCont = async (req, res, next) => {
    try {
        const { password } = req.body;

        const teacher = await updateTeacherPassword_handuller(
            req.params.id,
            password
        );

        return res.status(200).json({
            status: true,
            message: "Teacher password updated successfully",
            data: teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHER LOGIN
// ========================================

export const teacherLoginCont = async (req, res, next) => {
    try {
        const { email, password } = req.body;

        const result = await teacherLogin_handuller(
            email,
            password
        );

        // Store the JWT in an HttpOnly cookie.
        res.cookie("adminToken", loggedInAdmin.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/"
});

        return res.status(200).json({
            status: true,
            message: "Teacher login successful",
            data: {
                teacher: result.teacher
            }
        });

    } catch (error) {
        next(error);
    }
};


export const teacherLogoutCont = async (req, res, next) => {
    try {
        res.clearCookie("teacherToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.status(200).json({
            status: true,
            message: "Teacher logged out successfully"
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET TEACHER PROFILE
// ========================================

export const getTeacherProfileCont = async (req, res, next) => {
    try {
        return res.status(200).json({
            status: true,
            message: "Teacher profile retrieved successfully",
            data: req.teacher
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// ACADEMIC PERIODS (teacher-safe, read only)
// GET /teacher/academic/periods
// ========================================

export const getTeacherAcademicPeriodsCont = async (req, res, next) => {
    try {
        const periods = await getAllAcademicPeriods_handuller();

        return res.status(200).json({
            status: true,
            message: "Academic periods retrieved successfully",
            data: periods
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET STUDENTS FROM TEACHER'S ASSIGNED CLASSES
// ========================================

export const getMyClassStudentsCont = async (req, res, next) => {
    try {
        const class_assignments = req.teacher.class_assignments || [];

        const class_ids = [
            ...new Set(
                class_assignments
                    .map(assignment => Number(assignment.class_id))
                    .filter(id => Number.isInteger(id) && id > 0)
            )
        ];

        const { page = 1, limit = 20 } = req.query;

        if (class_ids.length === 0) {
            return res.status(400).json({
                status: false,
                message: "No classes have been assigned to this teacher"
            });
        }

        const students = await getStudentsByTeacherClass_handuller(
            class_ids,
            page,
            limit
        );

        return res.status(200).json({
            status: true,
            message: "Students from assigned classes retrieved successfully",
            total_classes: class_ids.length,
            data: students
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// UPLOAD STUDENT RESULT
// ========================================

export const uploadStudentResultCont = async (req, res, next) => {
    try {
        const teacher_id = req.teacher.id;

        const result = await uploadStudentResult_handuller({
            ...req.body,
            teacher_id
        });

        return res.status(201).json({
            status: true,
            message: "Student result uploaded successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// SAVE STUDENT REPORT COMMENT
// ========================================

export const saveStudentReportCommentCont = async (req, res, next) => {
    try {
        const {
            student_id,
            academic_period_id,
            teacher_comment
        } = req.body;

        const savedComment = await saveStudentReportComment_handuller({
            student_id,
            academic_period_id,
            teacher_id: req.teacher.id,
            teacher_comment
        });

        return res.status(201).json({
            status: true,
            message: "Student report comment saved successfully",
            data: savedComment
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// UPDATE STUDENT RESULT
// ========================================

export const updateStudentResultCont = async (req, res, next) => {
    try {
        const { result_id } = req.params;

        const updatedResult = await updateStudentResult_handuller(
            result_id,
            req.body,
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Student result updated successfully",
            data: updatedResult
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// DELETE STUDENT RESULT
// ========================================

export const deleteStudentResultCont = async (req, res, next) => {
    try {
        const { result_id } = req.params;

        const deletedResult = await deleteStudentResult_handuller(
            result_id,
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Student result deleted successfully",
            data: deletedResult
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET CLASS SUBJECT RESULTS
// ========================================

export const getClassSubjectResultsCont = async (req, res, next) => {
    try {
        const {
            class_subject_id,
            academic_period_id
        } = req.params;

        const results = await getClassSubjectResults_handuller(
            class_subject_id,
            academic_period_id,
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Class subject results retrieved successfully",
            total_students: results.length,
            data: results
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// SUBMIT STUDENT RESULTS
// ========================================

export const submitStudentResultSubmissionCont = async (req, res, next) => {
    try {
        const {
            class_subject_id,
            academic_period_id
        } = req.body;

        const submission = await submitStudentResultSubmission_handuller(
            class_subject_id,
            academic_period_id,
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Student results submitted successfully for admin review",
            data: submission
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// RESUBMIT A REJECTED REPORT CARD
// POST /teacher/students/report-card/resubmit
// ========================================

export const resubmitReportCardCont = async (req, res, next) => {
    try {
        const { student_id, academic_period_id } = req.body;

        const decision = await resubmitRejectedReportCard_handuller({
            student_id,
            academic_period_id,
            teacher_id: req.teacher.id
        });

        return res.status(200).json({
            status: true,
            message: "Corrections sent for admin review",
            data: decision
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET REJECTED RESULT SUBMISSIONS
// GET /teacher/students/results/rejected
// ========================================

export const getTeacherRejectedSubmissionsCont = async (req, res, next) => {
    try {
        const submissions = await getTeacherRejectedSubmissions_handuller(
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Rejected student results retrieved successfully",
            total_submissions: submissions.length,
            data: submissions
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET SUBMITTED RESULT SUBMISSIONS (awaiting admin review)
// GET /teacher/students/results/submitted
// ========================================

export const getTeacherSubmittedSubmissionsCont = async (req, res, next) => {
    try {
        const submissions = await getTeacherSubmittedSubmissions_handuller(
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Submitted results retrieved successfully",
            total_submissions: submissions.length,
            data: submissions
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET APPROVED RESULT SUBMISSIONS (approved or published)
// GET /teacher/students/results/approved
// ========================================

export const getTeacherApprovedSubmissionsCont = async (req, res, next) => {
    try {
        const submissions = await getTeacherApprovedSubmissions_handuller(
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Approved results retrieved successfully",
            total_submissions: submissions.length,
            data: submissions
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET ALL OF THIS TEACHER'S SUBMISSIONS
// GET /teacher/students/results/submissions
// ========================================

export const getTeacherSubmissionsCont = async (req, res, next) => {
    try {
        const submissions = await getTeacherSubmissions_handuller(
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Result submissions retrieved successfully",
            total_submissions: submissions.length,
            data: submissions
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// ONE SUBMISSION WITH STUDENT SCORES
// GET /teacher/students/results/submissions/:submission_id
// ========================================

export const getTeacherSubmissionDetailCont = async (req, res, next) => {
    try {
        const detail = await getTeacherSubmissionDetail_handuller(
            req.params.submission_id,
            req.teacher.id
        );

        return res.status(200).json({
            status: true,
            message: "Result submission retrieved successfully",
            data: detail
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// APPROVED RESULTS FOR ONE OF THE TEACHER'S CLASSES
// GET /teacher/class/approved-results?class_id=&academic_period_id=
// ========================================

export const getTeacherClassApprovedResultsCont = async (req, res, next) => {
    try {
        const { class_id, academic_period_id } = req.query;

        const results = await getTeacherClassApprovedResults_handuller(
            req.teacher,
            class_id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Approved class results retrieved successfully",
            data: results
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// STUDENT-BY-STUDENT RESULTS OVERVIEW FOR ONE CLASS
// GET /teacher/class/results-overview?class_id=&academic_period_id=
// ========================================

export const getTeacherClassResultsOverviewCont = async (req, res, next) => {
    try {
        const { class_id, academic_period_id } = req.query;

        const overview = await getTeacherClassResultsOverview_handuller(
            req.teacher,
            class_id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Class results overview retrieved successfully",
            data: overview
        });

    } catch (error) {
        next(error);
    }
};