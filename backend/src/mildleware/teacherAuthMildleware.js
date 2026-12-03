
import jwt from "jsonwebtoken";
import createError from "http-errors";
import { getTeacherById } from "../models/teacherModel.js";

const teacherAuthMildleware = async (req, res, next) => {
    try {
        // Read JWT from the HttpOnly cookie.
        const token = req.cookies?.teacherToken;

        if (!token) {
            throw createError(401, "Teacher authentication required");
        }

        // Verify JWT.
        const decoded = jwt.verify(
            token,
            process.env.JWT_SECRET,
            {
                algorithms: ["HS256"]
            }
        );

        if (decoded.role !== "teacher") {
            throw createError(403, "Teacher access only");
        }

        // Retrieve teacher using JWT subject.
        const teacher = await getTeacherById(decoded.sub);

        if (!teacher) {
            throw createError(401, "Teacher account not found");
        }

        if (teacher.status !== "active") {
            throw createError(403, "Your teacher account is not active");
        }

        // Attach teacher details to the request.
        req.teacher = teacher;

        next();

    } catch (error) {
        next(error);
    }
};

export default teacherAuthMildleware;
