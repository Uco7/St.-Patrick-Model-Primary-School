import { getPublicSchoolStats_handuller } from "../services/publicStatsServices.js";


// ========================================
// PUBLIC SCHOOL STATISTICS (no login needed)
// GET /public/school-stats
// ========================================



export const getPublicSchoolStatsCont = async (req, res, next) => {
    try {
        const stats = await getPublicSchoolStats_handuller();

        return res.status(200).json({
            status: true,
            message: "School figures retrieved successfully",
            data: stats
        });

    } catch (error) {
        next(error);
    }
};