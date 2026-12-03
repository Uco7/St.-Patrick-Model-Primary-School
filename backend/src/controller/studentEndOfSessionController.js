
import {
    getStudentEndOfSessionSummary_handuller
} from "../services/studentEndOfSessionService.js";


export const getStudentEndOfSessionSummaryCont = async (
    req,
    res,
    next
) => {
    try {
        const { student_id } = req.params;
        const { academic_year } = req.query;

        const result = await getStudentEndOfSessionSummary_handuller(
            student_id,
            academic_year
        );

        res.status(200).json({
            status: true,
            message: "End-of-session results retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};
