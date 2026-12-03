import jwt from "jsonwebtoken";
import createError from "http-errors";

import {
    getStudentById
} from "../models/studentsModel.js";


const studentAuthMildleware = async (req, res, next) => {

    try {

        // Retrieve JWT from the HttpOnly cookie set at student login.
        const token = req.cookies?.studentToken;

        if (!token) {
            throw createError(
                401,
                "Student authentication token is required"
            );
        }

        // Verify JWT token.
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        // Ensure the token belongs to a student.
        if (decoded.role !== "student") {
            throw createError(
                403,
                "Access denied. Student account required"
            );
        }

        // Retrieve the student using the ID stored in the token.
        const student = await getStudentById(decoded.sub);

        if (!student) {
            throw createError(
                401,
                "Student account no longer exists"
            );
        }

        // Attach authenticated student to request.
        req.student = student;

        next();

    } catch (error) {

        if (error.name === "JsonWebTokenError" ||
            error.name === "TokenExpiredError" ||
            error.name === "NotBeforeError") {

            return next(
                createError(401, "Invalid or expired student token")
            );
        }

        next(error);
    }
};

export default studentAuthMildleware;