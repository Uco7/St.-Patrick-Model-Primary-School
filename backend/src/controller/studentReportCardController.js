
import {
    getStudentResultsByPeriod_handuller
} from "../services/student_resultsServices.js";


export const getMyReportCardCont = async (req, res, next) => {

    try {

        const { academic_period_id } = req.query;

        // Always use the authenticated student's ID.
        const reportCard = await getStudentResultsByPeriod_handuller(
            req.student.id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Student report card retrieved successfully",
            data: reportCard
        });

    } catch (error) {
        next(error);
    }
};



export const getAdminStudentReportCardCont = async (req, res, next) => {
    try {
        const { student_id } = req.params;
        const { academic_period_id } = req.query;

        const reportCard = await getStudentResultsByPeriod_handuller(
            student_id,
            academic_period_id
        );

        return res.status(200).json({
            status: true,
            message: "Student report card retrieved successfully",
            data: reportCard
        });

    } catch (error) {
        next(error);
    }
};
