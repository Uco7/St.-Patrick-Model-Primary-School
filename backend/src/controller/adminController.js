import {
    adminLogin_handuller,
    createAdminHandluler,
    getAllAdmin_handuler,
    getAdminById_handuller,
    updateAdminById_handller,
    deleteAdminById_handuller,
    updateAdminPassword_handuller,
    deactivateAdminAccountById_handuller,
    reactivateAdminById_handuller,
    getAllAdminStatistics_handuller,
    getDashboardOverview_handuller,
    resetAdminPassword_handuller,
    getClassSubjects_handuller,
    getAllAcademicPeriods_handuller
} from "../services/adminService.js";

import {
    approveStudentResultSubmission_handuller,
    getStudentResultsForReview_handuller,
    getSubmittedStudentResultSubmissions_handuller,
    publishStudentResultSubmission_handuller,
    rejectStudentResultSubmission_handuller,
    getClassResultSummary_handuller,
    publishClassResults_handuller,
    publishStudentReportCard_handuller,
    rejectStudentReportCard_handuller
} from "../services/student_result_submissionsServices.js";

import {
    getStudentResultsByPeriod_handuller,
    adminUploadStudentResults_handuller,
    publishAdminStudentResultSubmission_handuller
} from "../services/student_resultsServices.js";

import { generateStudentReportCardPdf } from "../services/studentReportCardPdfService.js";

export const adminLoginCont = async (req, res, next) => {
    try {
        const { email, password } = req.body;
        const loggedInAdmin = await adminLogin_handuller(email, password);

        // res.cookie("adminToken", loggedInAdmin.token, {
        //     httpOnly: true,
        //     secure: process.env.NODE_ENV === "production",
        //     sameSite: "lax",
        //     maxAge: 24 * 60 * 60 * 1000,
        //     path: "/"
        // });
          res.cookie("adminToken", loggedInAdmin.token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 24 * 60 * 60 * 1000,
    path: "/"
});
       
       
        return res.status(200).json({
            status: true,
            message: "login success",
            data: {
                admin: loggedInAdmin.admin
            }
        });
    } catch (error) {
        next(error);
    }
};

export const adminLogoutCont = async (req, res, next) => {
    try {
        res.clearCookie("adminToken", {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/"
        });

        return res.status(200).json({
            status: true,
            message: "Admin logged out successfully"
        });
    } catch (error) {
        next(error);
    }
};

export const createAdminCont = async (req, res, next) => {
    try {
        const { full_name, email, password } = req.body;
        const newadmin = await createAdminHandluler(full_name, email, password);

        return res.status(201).json({
            status: true,
            message: "admin created successfuly",
            data: newadmin
        });
    } catch (error) {
        console.log("internal server error", error.message);
        next(error);
    }
};

export const getAllAdminsCont = async (req, res, next) => {
    try {
        const {
            is_active,
            page,
            limit,
            search,
            sortBy,
            order
        } = req.query;

        const result = await getAllAdmin_handuler(
            is_active,
            page,
            limit,
            search,
            sortBy,
            order
        );

        return res.status(200).json({
            status: true,
            message: "Admins retrieved successfully",
            pagination: {
                totalAdmins: result.totalAdmins,
                currentPage: result.currentPage,
                limit: result.limit,
                totalPages: result.totalPages,
                hasNextPage: result.hasNextPage,
                hasPrevPage: result.hasPrevPage
            },
            data: result.admins
        });
    } catch (error) {
        next(error);
    }
};

export const getAllAdminStatisticsCont = async (req, res, next) => {
    try {
        const statistics = await getAllAdminStatistics_handuller();

        return res.status(200).json({
            status: true,
            message: "Admin statistics retrieved successfully",
            data: statistics
        });
    } catch (error) {
        next(error);
    }
};

export const getAdminByIdCont = async (req, res, next) => {
    try {
        const { id } = req.params;
        const admin = await getAdminById_handuller(id);

        return res.status(200).json({
            status: true,
            message: "admin data retrieved successfully",
            data: admin
        });
    } catch (error) {
        next(error);
    }
};

export const updateAdminByIdCont = async (req, res, next) => {
    try {
        const { id } = req.params;
        const adminData = req.body;
        const updatedAdmin = await updateAdminById_handller(id, adminData);

        return res.status(200).json({
            status: true,
            message: "admin update successfull",
            data: updatedAdmin
        });
    } catch (error) {
        next(error);
    }
};

export const deleteAdminByIdCont = async (req, res, next) => {
    try {
        const { id } = req.params;
        const currentAdminId = req.admin.id;
        const deletedAdmin = await deleteAdminById_handuller(id, currentAdminId);

        return res.status(200).json({
            status: true,
            message: "admin deleted successfully",
            data: deletedAdmin
        });
    } catch (error) {
        next(error);
    }
};

export const updateAdminPasswordCont = async (req, res, next) => {
    try {
        const adminId = req.admin.id;
        const { currentPassword, newPassword } = req.body;

        const passwordChanged = await updateAdminPassword_handuller(
            adminId,
            currentPassword,
            newPassword
        );

        return res.status(200).json({
            status: true,
            message: "admin password updated successfully",
            data: passwordChanged
        });
    } catch (error) {
        next(error);
    }
};

export const deactivateAdminAccountBYIdCont = async (req, res, next) => {
    try {
        const { id } = req.params;
        const currentId = req.admin.id;

        const deactivatedAdmin = await deactivateAdminAccountById_handuller(
            id,
            currentId
        );

        return res.status(200).json({
            status: true,
            message: "Admin account deactivated successfully",
            data: deactivatedAdmin
        });
    } catch (error) {
        next(error);
    }
};

export const reactivateAdminByIdCont = async (req, res, next) => {
    try {
        const { id } = req.params;
        const activatedAdmin = await reactivateAdminById_handuller(id);

        return res.status(200).json({
            status: true,
            message: "Admin account activated successfully",
            data: activatedAdmin
        });
    } catch (error) {
        next(error);
    }
};

export const getDashboardOverviewCont = async (req, res, next) => {
    try {
        const dashboard = await getDashboardOverview_handuller();

        return res.status(200).json({
            status: true,
            message: "Dashboard overview retrieved successfully",
            data: dashboard
        });
    } catch (error) {
        next(error);
    }
};

export const getStudentReportCardCont = async (req, res, next) => {
    try {
        const { student_id, academic_period_id } = req.params;

        const results = await getStudentResultsByPeriod_handuller(
            student_id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Student report card retrieved successfully",
            data: results
        });
    } catch (error) {
        next(error);
    }
};

export const downloadStudentReportCardPdfCont = async (req, res, next) => {
    try {
        const { student_id, academic_period_id } = req.params;

        const reportCard = await getStudentResultsByPeriod_handuller(
            student_id,
            academic_period_id
        );

        generateStudentReportCardPdf(reportCard, res);
    } catch (error) {
        next(error);
    }
};

// Review view returns teacher submissions awaiting approval/publication.
// Published view is used by the separate Published Results page.
export const getSubmittedStudentResultSubmissionsCont = async (req, res, next) => {
    try {
        const submissions =
            await getSubmittedStudentResultSubmissions_handuller(req.query.view);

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

export const getStudentResultsForReviewCont = async (req, res, next) => {
    try {
        const { submission_id } = req.params;

        const results = await getStudentResultsForReview_handuller(
            submission_id,
            req.query.view
        );

        return res.status(200).json({
            status: true,
            message: "Student results retrieved successfully for review",
            total_students: results.length,
            data: results
        });
    } catch (error) {
        next(error);
    }
};

// Optional body: { admin_comment }
export const approveStudentResultSubmissionCont = async (req, res, next) => {
    try {
        const { submission_id } = req.params;

        const submission = await approveStudentResultSubmission_handuller(
            submission_id,
            req.admin.id,
            req.body?.admin_comment
        );

        return res.status(200).json({
            status: true,
            message: "Student results approved successfully",
            data: submission
        });
    } catch (error) {
        next(error);
    }
};

// Required body: { admin_comment }
export const rejectStudentResultSubmissionCont = async (req, res, next) => {
    try {
        const { submission_id } = req.params;
        const { admin_comment } = req.body;

        const submission = await rejectStudentResultSubmission_handuller(
            submission_id,
            req.admin.id,
            admin_comment
        );

        return res.status(200).json({
            status: true,
            message: "Student results rejected successfully",
            data: submission
        });
    } catch (error) {
        next(error);
    }
};

// Publishes one subject submission (teacher or admin-uploaded).
// Optional body: { admin_comment }
export const publishStudentResultSubmissionCont = async (req, res, next) => {
    try {
        const { submission_id } = req.params;

        const submission = await publishStudentResultSubmission_handuller(
            submission_id,
            req.admin.id,
            req.body?.admin_comment
        );

        return res.status(200).json({
            status: true,
            message: "Student results published successfully",
            data: submission
        });
    } catch (error) {
        next(error);
    }
};

// Kept for the existing admin-submissions route.
export const publishAdminStudentResultSubmissionCont = async (req, res, next) => {
    try {
        const { submission_id } = req.params;

        const submission = await publishAdminStudentResultSubmission_handuller(
            submission_id,
            req.admin.id
        );

        return res.status(200).json({
            status: true,
            message: "Admin-uploaded student results published successfully",
            data: submission
        });
    } catch (error) {
        next(error);
    }
};

export const resetAdminPasswordCont = async (req, res, next) => {
    try {
        const adminId = req.params.id;
        const { newPassword } = req.body;

        const passwordUpdated = await resetAdminPassword_handuller(
            adminId,
            newPassword
        );

        return res.status(200).json({
            status: true,
            message: "Admin password reset successfully",
            data: passwordUpdated
        });
    } catch (error) {
        next(error);
    }
};

export const uploadAdminStudentResultsCont = async (req, res, next) => {
    try {
        const {
            student_id,
            academic_period_id,
            results
        } = req.body;

        const uploadedResults = await adminUploadStudentResults_handuller({
            student_id,
            academic_period_id,
            admin_id: req.admin.id,
            results
        });

        return res.status(201).json({
            status: true,
            message: "Student results uploaded successfully",
            data: uploadedResults
        });
    } catch (error) {
        next(error);
    }
};

// Query: ?class_id=&academic_period_id=
export const getClassResultSummaryCont = async (req, res, next) => {
    try {
        const { class_id, academic_period_id } = req.query;

        const summary = await getClassResultSummary_handuller(
            class_id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Class result summary retrieved successfully",
            data: summary
        });
    } catch (error) {
        next(error);
    }
};

// Body: { class_id, academic_period_id, admin_comment? }
export const publishClassResultsCont = async (req, res, next) => {
    try {
        const { class_id, academic_period_id, admin_comment } = req.body;

        const published = await publishClassResults_handuller({
            class_id,
            academic_period_id,
            admin_id: req.admin.id,
            admin_comment
        });

        return res.status(200).json({
            status: true,
            message: "Class results published successfully",
            data: published
        });
    } catch (error) {
        next(error);
    }
};

export const publishStudentReportCardCont = async (req, res, next) => {
    try {
        const { student_id, academic_period_id, admin_comment } = req.body;
        const publication = await publishStudentReportCard_handuller({
            student_id,
            academic_period_id,
            admin_id: req.admin.id,
            admin_comment
        });
        return res.status(200).json({
            status: true,
            message: "Student report card published successfully",
            data: publication
        });
    } catch (error) {
        next(error);
    }
};

export const rejectStudentReportCardCont = async (req, res, next) => {
    try {
        const { student_id, academic_period_id, admin_comment } = req.body;
        const decision = await rejectStudentReportCard_handuller({
            student_id,
            academic_period_id,
            admin_id: req.admin.id,
            admin_comment
        });
        return res.status(200).json({
            status: true,
            message: "Student results rejected successfully",
            data: decision
        });
    } catch (error) {
        next(error);
    }
};

export const getAllAcademicPeriodsCont = async (req, res, next) => {
    try {
        const academicPeriods = await getAllAcademicPeriods_handuller();

        return res.status(200).json({
            success: true,
            message: "Academic periods retrieved successfully",
            data: academicPeriods
        });
    } catch (error) {
        next(error);
    }
};

export const getClassSubjectsCont = async (req, res, next) => {
    try {
        const { className } = req.params;
        const classSubjects = await getClassSubjects_handuller(className);

        return res.status(200).json({
            success: true,
            message: "Class subjects retrieved successfully",
            data: classSubjects
        });
    } catch (error) {
        next(error);
    }
};
