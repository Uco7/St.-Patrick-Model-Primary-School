import createError from "http-errors";
import jwt from "jsonwebtoken";

import {
    createStudents,
    getAllStudents,
    getStudentById,
    countTotalStudents,
    updateStudent,
    deleteStudent,
    getStudentsByClassStatistics,
    getStudentGenderStatistics,
    getMonthlyRegisteredStudentStatistics,
    getStudentAgeStatistics,
    getRecentRegisteredStudents,
    getStudentsByClass,
    countStudentsByClass,
    getStudentByAdmissionNumberModel
} from "../models/studentsModel.js";

import {
    getStudentAttendanceHistory,
    getStudentAttendanceStatistics
} from "../models/attendanceModel.js";

import {
    getAllAcademicPeriods_handuller
} from "./adminService.js";


// ========================================
// REUSABLE DATE VALIDATION
// ========================================

const validateStudentDateOfBirth = (date_of_birth) => {

    if (
        date_of_birth === undefined ||
        date_of_birth === null ||
        date_of_birth === ""
    ) {
        return null;
    }

    if (
        typeof date_of_birth !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(date_of_birth)
    ) {
        throw createError(
            400,
            "Date of birth must use YYYY-MM-DD format"
        );
    }

    const date = new Date(`${date_of_birth}T00:00:00.000Z`);

    if (
        Number.isNaN(date.getTime()) ||
        date.toISOString().slice(0, 10) !== date_of_birth
    ) {
        throw createError(
            400,
            "Please provide a valid date of birth"
        );
    }

    const today = new Date(
        `${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`
    );

    if (date > today) {
        throw createError(
            400,
            "Date of birth cannot be in the future"
        );
    }

    return date_of_birth;
};


// ========================================
// CREATE STUDENT
// ========================================

export const CreateStudents_handuller = async (student) => {

    if (
        !student ||
        typeof student !== "object" ||
        Array.isArray(student)
    ) {
        throw createError(
            400,
            "Student details are required"
        );
    }

    const {
        full_name,
        class_id,
        date_of_birth,
        gender
    } = student;


    // Validate full name

    if (
        typeof full_name !== "string" ||
        !full_name.trim()
    ) {
        throw createError(
            400,
            "Student full name is required"
        );
    }


    // Validate class ID

    if (
        !Number.isInteger(Number(class_id)) ||
        Number(class_id) < 1
    ) {
        throw createError(
            400,
            "Please select a valid student class"
        );
    }


    // Validate date of birth

    const validatedDate = validateStudentDateOfBirth(
        date_of_birth
    );


    // Validate gender

    if (
        !gender ||
        !["Male", "Female"].includes(gender)
    ) {
        throw createError(
            400,
            "Gender must be Male or Female"
        );
    }


    // Create student

    const result = await createStudents({

        full_name: full_name.trim(),

        class_id: Number(class_id),

        date_of_birth: validatedDate,

        gender

    });


    if (!result) {
        throw createError(
            400,
            "Selected class does not exist"
        );
    }

    return result;
};


// ========================================
// GET ALL STUDENTS
// ========================================

export const getAllStudents_handuller = async (
    page = 1,
    limit = 20
) => {

    const currentPage = Math.max(
        1,
        Number.parseInt(page, 10) || 1
    );

    const maxLimit = Math.min(
        100,
        Math.max(1, Number.parseInt(limit, 10) || 20)
    );

    const offset = (currentPage - 1) * maxLimit;

    const [students, total] = await Promise.all([

        getAllStudents(maxLimit, offset),

        countTotalStudents()

    ]);

    return {
        page: currentPage,
        total,
        maxLimit,
        pageSize: Math.ceil(total / maxLimit),
        students
    };
};


// ========================================
// GET STUDENT BY ID
// ========================================

export const getStudentById_handuller = async (id) => {

    if (!/^[1-9]\d*$/.test(String(id))) {

        throw createError(
            400,
            "Student ID must be a positive integer"
        );
    }

    const student = await getStudentById(id);

    if (!student) {

        throw createError(
            404,
            "Student not found"
        );
    }

    return student;
};


// ========================================
// UPDATE STUDENT
// ========================================

export const updateStudent_handuller = async (id, student) => {

    if (!/^[1-9]\d*$/.test(String(id))) {

        throw createError(
            400,
            "Student ID must be a positive integer"
        );
    }

    if (
        !student ||
        typeof student !== "object" ||
        Array.isArray(student)
    ) {

        throw createError(
            400,
            "Student details are required"
        );
    }

    const {
        full_name,
        class_id,
        date_of_birth,
        gender
    } = student;


    // Validate full name

    if (
        typeof full_name !== "string" ||
        !full_name.trim()
    ) {

        throw createError(
            400,
            "Student full name is required"
        );
    }


    // Validate class ID

    if (
        !Number.isInteger(Number(class_id)) ||
        Number(class_id) < 1
    ) {

        throw createError(
            400,
            "Please select a valid student class"
        );
    }


    // Validate date of birth

    const validatedDate = validateStudentDateOfBirth(
        date_of_birth
    );


    // Validate gender

    if (
        !gender ||
        !["Male", "Female"].includes(gender)
    ) {

        throw createError(
            400,
            "Gender must be Male or Female"
        );
    }


    const updatedStudent = await updateStudent(id, {

        full_name: full_name.trim(),

        class_id: Number(class_id),

        date_of_birth: validatedDate,

        gender

    });


    if (!updatedStudent) {

        throw createError(
            404,
            "Student not found or selected class does not exist"
        );
    }

    return updatedStudent;
};


// ========================================
// DELETE STUDENT
// ========================================

export const deleteStudent_handuler = async (id) => {

    if (!/^[1-9]\d*$/.test(String(id))) {

        throw createError(
            400,
            "Student ID must be a positive integer"
        );
    }

    const deleted = await deleteStudent(id);

    if (!deleted) {

        throw createError(
            404,
            "Student not found"
        );
    }

    return deleted;
};


// ========================================
// STUDENTS BY CLASS STATISTICS
// ========================================

export const getStudentsByClassStatistics_handuller = async () => {

    const statistics = await getStudentsByClassStatistics();

    return statistics.map((item) => ({

        class_name: item.class_name,

        total_students_in_class: Number(
            item.total_students_in_class
        )

    }));
};


// ========================================
// STUDENT GENDER STATISTICS
// ========================================

export const getStudentGenderStatistics_handuller = async () => {

    const statistics = await getStudentGenderStatistics();

    return statistics.map((item) => ({

        gender: item.gender,

        total_students_by_gender: Number(
            item.total_students_by_gender
        )

    }));
};


// ========================================
// MONTHLY REGISTERED STUDENTS
// ========================================

export const getMonthlyRegisteredStudentStatistics_handuller = async () => {

    const statistics =
        await getMonthlyRegisteredStudentStatistics();

    return statistics.map((item) => ({

        month: item.month,

        total_students_registered_per_month: Number(
            item.total_students_registered_per_month
        )

    }));
};


// ========================================
// STUDENT AGE STATISTICS
// ========================================

export const getStudentAgeStatistics_handuller = async () => {

    const statistics = await getStudentAgeStatistics();

    return statistics.map((item) => ({

        age_group: item.age_group,

        total_students: Number(item.total_students)

    }));
};


// ========================================
// RECENT REGISTERED STUDENTS
// ========================================

export const getRecentRegisteredStudents_handuller = async () => {

    const students = await getRecentRegisteredStudents();

    return students;
};


// ========================================
// GET STUDENTS BY TEACHER'S ASSIGNED CLASSES
// ========================================

export const getStudentsByTeacherClass_handuller = async (
    class_ids,
    page = 1,
    limit = 20
) => {

    // Validate assigned class IDs

    if (!Array.isArray(class_ids) || class_ids.length === 0) {
        throw createError(
            400,
            "No valid class assignments found"
        );
    }

    const normalizedClassIds = [
        ...new Set(
            class_ids.map(Number)
        )
    ];

    if (
        normalizedClassIds.some(
            id => !Number.isInteger(id) || id < 1
        )
    ) {
        throw createError(
            400,
            "Invalid class IDs"
        );
    }

    // Validate pagination

    if (
        !Number.isInteger(Number(page)) ||
        Number(page) < 1
    ) {
        throw createError(
            400,
            "Invalid page number"
        );
    }

    if (
        !Number.isInteger(Number(limit)) ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw createError(
            400,
            "Limit must be between 1 and 100"
        );
    }

    page = Number(page);
    limit = Number(limit);

    // Retrieve students

    const students = await getStudentsByClass(
        normalizedClassIds,
        page,
        limit
    );

    // Count students

    const total = await countStudentsByClass(
        normalizedClassIds
    );

    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        assigned_class_ids: normalizedClassIds,
        students
    };
};


// ========================================
// STUDENT LOGIN
// ========================================

export const studentLogin_handuller = async (admission_number) => {

    if (
        !admission_number ||
        typeof admission_number !== "string"
    ) {

        throw createError(
            400,
            "Admission number is required"
        );
    }


    const normalizedAdmissionNumber = admission_number
        .trim()
        .toUpperCase();


    // Find student

    const student = await getStudentByAdmissionNumberModel(
        normalizedAdmissionNumber
    );


    if (!student) {

        throw createError(
            401,
            "Invalid admission number"
        );
    }


    // Generate student JWT token

    const token = jwt.sign(

        {
            role: "student"
        },

        process.env.JWT_SECRET,

        {
            subject: String(student.id),

            expiresIn: process.env.JWT_EXPIRES_IN || "1d",

            algorithm: "HS256"
        }

    );


    return {

        student: {

            id: student.id,

            admission_number: student.admission_number,

            full_name: student.full_name,

            gender: student.gender,

            class_name: student.class_name,

            class_id: student.class_id

        },

        token

    };
};


// ========================================
// GET STUDENT PROFILE
// ========================================

export const getStudentProfile_handuller = async (student_id) => {

    if (!student_id) {

        throw createError(
            400,
            "Student ID is required"
        );
    }


    const student = await getStudentById(student_id);


    if (!student) {

        throw createError(
            404,
            "Student profile not found"
        );
    }


    return student;
};


// ========================================
// STUDENT PORTAL: ATTENDANCE HELPERS
// ========================================

const MAX_ATTENDANCE_RANGE_DAYS = 366;

const isValidAttendanceDate = (date) => {

    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);

    const parsed = new Date(Date.UTC(year, month - 1, day));

    return (
        parsed.getUTCFullYear() === year &&
        parsed.getUTCMonth() + 1 === month &&
        parsed.getUTCDate() === day
    );
};

const pad = (number) => String(number).padStart(2, "0");

// pg returns DATE columns as JS Dates at local midnight. The local getters
// avoid the one-day shift that toISOString() can cause.
const toDateString = (value) => {

    if (typeof value === "string") {
        return value.slice(0, 10);
    }

    const date = new Date(value);

    return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
};

const getDayName = (dateString) =>
    new Date(`${dateString}T00:00:00Z`).toLocaleDateString("en-US", {
        weekday: "long",
        timeZone: "UTC"
    });


// ========================================
// STUDENT PORTAL: MY ATTENDANCE
// Records and a summary for the logged-in student only.
// The rate counts late as attended, like the teacher reports.
// ========================================

export const getMyAttendance_handuller = async (
    student_id,
    start_date,
    end_date
) => {

    if (!student_id) {

        throw createError(
            401,
            "Student authentication is required"
        );
    }

    if (!start_date || !end_date) {

        throw createError(
            400,
            "Start date and end date are required"
        );
    }

    if (
        !isValidAttendanceDate(start_date) ||
        !isValidAttendanceDate(end_date)
    ) {

        throw createError(
            400,
            "Dates must be valid and use YYYY-MM-DD format"
        );
    }

    if (start_date > end_date) {

        throw createError(
            400,
            "Start date cannot be after end date"
        );
    }

    const rangeDays =
        (Date.parse(`${end_date}T00:00:00Z`) -
            Date.parse(`${start_date}T00:00:00Z`)) /
        86400000;

    if (rangeDays > MAX_ATTENDANCE_RANGE_DAYS) {

        throw createError(
            400,
            "Date range cannot be longer than one year"
        );
    }

    const [records, statistics] = await Promise.all([

        getStudentAttendanceHistory(
            Number(student_id),
            start_date,
            end_date,
            1,
            400
        ),

        getStudentAttendanceStatistics(
            Number(student_id),
            start_date,
            end_date
        )

    ]);

    const totalDays = Number(statistics.total_days);
    const presentDays = Number(statistics.present_days);
    const absentDays = Number(statistics.absent_days);
    const lateDays = Number(statistics.late_days);

    return {

        start_date,
        end_date,

        summary: {

            total_days: totalDays,
            present_days: presentDays,
            absent_days: absentDays,
            late_days: lateDays,

            attendance_percentage:
                totalDays === 0
                    ? 0
                    : Number(
                        (
                            ((presentDays + lateDays) / totalDays) * 100
                        ).toFixed(1)
                    )
        },

        records: records.map((record) => {

            const attendance_date = toDateString(record.attendance_date);

            return {
                id: record.id,
                attendance_date,
                day: getDayName(attendance_date),
                status: record.status
            };
        })
    };
};


// ========================================
// STUDENT PORTAL: ACADEMIC PERIODS
// Read-only list for the student's results page.
// ========================================

export const getStudentAcademicPeriods_handuller = async () => {

    const periods = await getAllAcademicPeriods_handuller();

    return periods;
};