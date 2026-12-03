import {
    getAllClasses_handuller,
    getClassById_handuller
} from "../services/classesServices.js";


// ========================================
// GET ALL CLASSES
// ========================================

export const getAllClassesCont = async (req, res, next) => {

    try {

        const classes = await getAllClasses_handuller();

        return res.status(200).json({
            status: true,
            message: "Classes retrieved successfully",
            data: classes
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET CLASS BY ID
// ========================================

export const getClassByIdCont = async (req, res, next) => {

    try {

        const { id } = req.params;

        const schoolClass = await getClassById_handuller(id);

        return res.status(200).json({
            status: true,
            message: "Class retrieved successfully",
            data: schoolClass
        });

    } catch (error) {
        next(error);
    }
};