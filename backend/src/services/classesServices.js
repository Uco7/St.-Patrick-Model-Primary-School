import createError from "http-errors";

import {
    getAllClasses,
    getClassById
} from "../models/classesModel.js";


// ========================================
// GET ALL CLASSES
// ========================================

export const getAllClasses_handuller = async () => {

    const classes = await getAllClasses();

    return classes;
};


// ========================================
// GET CLASS BY ID
// ========================================

export const getClassById_handuller = async (id) => {

    if (!/^[1-9]\d*$/.test(String(id))) {
        throw createError(
            400,
            "Class ID must be a positive integer"
        );
    }

    const schoolClass = await getClassById(Number(id));

    if (!schoolClass) {
        throw createError(
            404,
            "Class not found"
        );
    }

    return schoolClass;
};