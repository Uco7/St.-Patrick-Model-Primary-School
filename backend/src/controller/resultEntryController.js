
import createError from "http-errors";

import {
    getClassById_handuller
} from "../services/classesServices.js";

import {
    getStudentsByTeacherClass_handuller
} from "../services/studentsServices.js";

import {
    getClassSubjects_handuller
} from "../services/adminService.js";


// ========================================
// GET STUDENTS IN A SELECTED CLASS
// ========================================

export const getResultEntryStudentsCont = async (req, res, next) => {
    try {
        const { classId } = req.params;
        const { page = 1, limit = 100 } = req.query;

        if (!/^[1-9]\d*$/.test(String(classId))) {
            throw createError(400, "Invalid class ID");
        }

        const schoolClass = await getClassById_handuller(classId);

        const result = await getStudentsByTeacherClass_handuller(
            [Number(classId)],
            page,
            limit
        );

        return res.status(200).json({
            status: true,
            message: "Students retrieved successfully",
            data: {
                class: schoolClass,
                ...result
            }
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// GET SUBJECTS FOR A SELECTED CLASS
// ========================================

export const getResultEntrySubjectsCont = async (req, res, next) => {
    try {
        const { classId } = req.params;

        if (!/^[1-9]\d*$/.test(String(classId))) {
            throw createError(400, "Invalid class ID");
        }

        const schoolClass = await getClassById_handuller(classId);

        const subjects = await getClassSubjects_handuller(
            schoolClass.class_name
        );

        return res.status(200).json({
            status: true,
            message: "Class subjects retrieved successfully",
            data: {
                class: schoolClass,
                subjects
            }
        });

    } catch (error) {
        next(error);
    }
};
