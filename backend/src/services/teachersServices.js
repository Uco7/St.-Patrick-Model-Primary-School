import bcrypt from "bcrypt";
import createError from "http-errors";
import jwt from "jsonwebtoken";

import {
    countTotalTeachers,
    createTeachers,
    deleteTeacherById,
    findTeacherByEmail,
    getAllTeachers,
    getTeacherById,
    getTeachersByClass,
    getTeachersByGender,
    getTeachersByStatus,
    getTeachersBySubject,
    updateTeacherById,
    updateTeacherPassword
} from "../models/teacherModel.js";


// ========================================
// VALIDATE CLASS ASSIGNMENTS
// ========================================

const validateClassAssignments = (assignments) => {
    if (!Array.isArray(assignments) || assignments.length === 0) {
        throw createError(400, "Assign at least one class and subject");
    }

    const seenClasses = new Set();

    return assignments.map((assignment) => {
        const classId = Number(assignment.class_id);

        if (!Number.isInteger(classId) || classId <= 0) {
            throw createError(400, "Invalid class ID");
        }

        if (seenClasses.has(classId)) {
            throw createError(400, "A class can only appear once in the assignments");
        }

        seenClasses.add(classId);

        if (
            !Array.isArray(assignment.subject_ids) ||
            assignment.subject_ids.length === 0
        ) {
            throw createError(
                400,
                `Select at least one subject for class ID ${classId}`
            );
        }

        const subjectIds = assignment.subject_ids.map(Number);

        if (
            subjectIds.some(
                subjectId =>
                    !Number.isInteger(subjectId) || subjectId <= 0
            )
        ) {
            throw createError(400, "Invalid subject ID");
        }

        return {
            class_id: classId,
            subject_ids: [...new Set(subjectIds)]
        };
    });
};


// ========================================
// TEACHER TYPE AND BIO
// ========================================

const TEACHER_TYPES = ["regular", "corper"];
const BIO_MAX_LENGTH = 1000;

const validateTeacherType = (value) => {
    if (!TEACHER_TYPES.includes(value)) {
        throw createError(400, "Teacher type must be regular or corper");
    }

    return value;
};

// Only corpers have a bio. Everyone else gets null.
const cleanBio = (value, teacherType) => {
    if (teacherType !== "corper" || value === undefined || value === null) {
        return null;
    }

    if (typeof value !== "string") {
        throw createError(400, "Bio must be text");
    }

    const bio = value.trim();

    if (bio.length > BIO_MAX_LENGTH) {
        throw createError(
            400,
            `Bio must be ${BIO_MAX_LENGTH} characters or fewer`
        );
    }

    return bio || null;
};


// ========================================
// REGISTER TEACHER
// ========================================

export const registerTeacher_handuller = async (teacher) => {
    const {
        full_name,
        email,
        password,
        gender,
        teacher_type,
        bio,
        class_assignments
    } = teacher;

    if (
        typeof full_name !== "string" ||
        !full_name.trim() ||
        typeof email !== "string" ||
        !email.trim() ||
        typeof password !== "string" ||
        !password ||
        !gender
    ) {
        throw createError(400, "All fields are required");
    }

    if (!["Male", "Female"].includes(gender)) {
        throw createError(400, "Gender must be Male or Female");
    }

    if (password.length < 8) {
        throw createError(400, "Password must be at least 8 characters");
    }

    const normalizedEmail = email.toLowerCase().trim();

    const existingTeacher = await findTeacherByEmail(normalizedEmail);

    if (existingTeacher) {
        throw createError(409, "A teacher with this email already exists");
    }

    const teacherType =
        teacher_type === undefined || teacher_type === ""
            ? "regular"
            : validateTeacherType(teacher_type);

    const cleanedBio = cleanBio(bio, teacherType);

    const cleanedAssignments = validateClassAssignments(class_assignments);

    const password_hash = await bcrypt.hash(password, 12);

    return await createTeachers({
        full_name: full_name.trim(),
        email: normalizedEmail,
        password_hash,
        gender,
        teacher_type: teacherType,
        bio: cleanedBio,
        class_assignments: cleanedAssignments
    });
};


// ========================================
// GET ALL TEACHERS
// ========================================

export const getAllTeachers_handuller = async (page = 1, limit = 20) => {
    if (!Number.isInteger(Number(page)) || Number(page) < 1) {
        throw createError(400, "Invalid page number");
    }

    if (
        !Number.isInteger(Number(limit)) ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw createError(400, "Limit must be between 1 and 100");
    }

    page = Number(page);
    limit = Number(limit);

    const teachers = await getAllTeachers(page, limit);
    const total = await countTotalTeachers();

    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        teachers
    };
};


// ========================================
// GET TEACHER BY ID
// ========================================

export const getTeacherById_handuller = async (id) => {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        throw createError(400, "Invalid teacher ID");
    }

    const teacher = await getTeacherById(Number(id));

    if (!teacher) {
        throw createError(404, "Teacher not found");
    }

    return teacher;
};


// ========================================
// UPDATE TEACHER
// ========================================

export const updateTeacherById_handuller = async (id, teacher) => {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        throw createError(400, "Invalid teacher ID");
    }

    const existingTeacher = await getTeacherById(Number(id));

    if (!existingTeacher) {
        throw createError(404, "Teacher not found");
    }

    const updatedData = { ...teacher };

    if (updatedData.full_name !== undefined) {
        if (
            typeof updatedData.full_name !== "string" ||
            !updatedData.full_name.trim()
        ) {
            throw createError(400, "Valid full name is required");
        }

        updatedData.full_name = updatedData.full_name.trim();
    }

    if (updatedData.email !== undefined) {
        if (
            typeof updatedData.email !== "string" ||
            !updatedData.email.trim()
        ) {
            throw createError(400, "Valid email is required");
        }

        updatedData.email = updatedData.email.toLowerCase().trim();

        const emailOwner = await findTeacherByEmail(updatedData.email);

        if (emailOwner && Number(emailOwner.id) !== Number(id)) {
            throw createError(409, "Another teacher already uses this email");
        }
    }

    if (
        updatedData.gender !== undefined &&
        !["Male", "Female"].includes(updatedData.gender)
    ) {
        throw createError(400, "Gender must be Male or Female");
    }

    if (
        updatedData.status !== undefined &&
        !["active", "suspended", "retired", "transferred"].includes(
            updatedData.status
        )
    ) {
        throw createError(400, "Invalid teacher status");
    }

    if (updatedData.teacher_type !== undefined) {
        validateTeacherType(updatedData.teacher_type);
    }

    if (
        updatedData.teacher_type !== undefined ||
        updatedData.bio !== undefined
    ) {
        const effectiveType =
            updatedData.teacher_type ?? existingTeacher.teacher_type;

        if (effectiveType !== "corper") {
            // A regular teacher has no bio.
            updatedData.bio = null;
        } else if (updatedData.bio !== undefined) {
            updatedData.bio = cleanBio(updatedData.bio, "corper");
        }
    }

    if (updatedData.class_assignments !== undefined) {
        updatedData.class_assignments = validateClassAssignments(
            updatedData.class_assignments
        );
    }

    return await updateTeacherById(Number(id), updatedData);
};


// ========================================
// DELETE TEACHER
// ========================================

export const deleteTeacherById_handuller = async (id) => {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        throw createError(400, "Invalid teacher ID");
    }

    const existingTeacher = await getTeacherById(Number(id));

    if (!existingTeacher) {
        throw createError(404, "Teacher not found");
    }

    return await deleteTeacherById(Number(id));
};


// ========================================
// TEACHER STATISTICS BY STATUS
// ========================================

export const getTeachersByStatus_handuller = async () => {
    const statistics = await getTeachersByStatus();

    return statistics.map(item => ({
        status: item.status,
        total: Number(item.total)
    }));
};


// ========================================
// TEACHER STATISTICS BY GENDER
// ========================================

export const getTeachersByGender_handuller = async () => {
    const statistics = await getTeachersByGender();

    return statistics.map(item => ({
        gender: item.gender,
        total: Number(item.total)
    }));
};


// ========================================
// TEACHER STATISTICS BY CLASS
// ========================================

export const getTeachersByClass_handuller = async () => {
    const statistics = await getTeachersByClass();

    return statistics.map(item => ({
        class_id: item.class_id,
        class_name: item.class_name,
        total: Number(item.total)
    }));
};


// ========================================
// TEACHER STATISTICS BY SUBJECT
// ========================================

export const getTeachersBySubject_handuller = async () => {
    const statistics = await getTeachersBySubject();

    return statistics.map(item => ({
        subject_id: item.subject_id,
        subject: item.subject,
        total: Number(item.total)
    }));
};


// ========================================
// TEACHERS DASHBOARD OVERVIEW
// ========================================

export const getTeachersOverview_handuller = async () => {
    const [
        total,
        byStatus,
        byGender,
        byClass,
        bySubject
    ] = await Promise.all([
        countTotalTeachers(),
        getTeachersByStatus_handuller(),
        getTeachersByGender_handuller(),
        getTeachersByClass_handuller(),
        getTeachersBySubject_handuller()
    ]);

    return {
        total_teachers: total,
        by_status: byStatus,
        by_gender: byGender,
        by_class: byClass,
        by_subject: bySubject
    };
};


// ========================================
// UPDATE TEACHER PASSWORD
// ========================================

export const updateTeacherPassword_handuller = async (id, password) => {
    if (!Number.isInteger(Number(id)) || Number(id) <= 0) {
        throw createError(400, "Invalid teacher ID");
    }

    if (typeof password !== "string" || password.length < 8) {
        throw createError(400, "Password must be at least 8 characters");
    }

    const existingTeacher = await getTeacherById(Number(id));

    if (!existingTeacher) {
        throw createError(404, "Teacher not found");
    }

    const password_hash = await bcrypt.hash(password, 12);

    return await updateTeacherPassword(Number(id), password_hash);
};


// ========================================
// TEACHER LOGIN
// ========================================

export const teacherLogin_handuller = async (email, password) => {
    if (!email || !password) {
        throw createError(400, "Email and password are required");
    }

    if (
        typeof email !== "string" ||
        typeof password !== "string"
    ) {
        throw createError(400, "Invalid login credentials");
    }

    const teacher = await findTeacherByEmail(email.toLowerCase().trim());

    if (!teacher) {
        throw createError(401, "Invalid email or password");
    }

    if (teacher.status !== "active") {
        throw createError(
            403,
            "Your account is not active. Contact the school administrator"
        );
    }

    const isPasswordValid = await bcrypt.compare(
        password,
        teacher.password_hash
    );

    if (!isPasswordValid) {
        throw createError(401, "Invalid email or password");
    }

    if (!process.env.JWT_SECRET) {
        throw createError(500, "JWT secret is not configured");
    }

    const token = jwt.sign(
        {
            id: teacher.id,
            role: "teacher"
        },
        process.env.JWT_SECRET,
        {
            expiresIn: process.env.JWT_EXPIRES_IN || "1d",
            algorithm: "HS256",
            subject: String(teacher.id)
        }
    );

    const {
        password_hash,
        ...teacherData
    } = teacher;

    return {
        teacher: teacherData,
        token
    };
};