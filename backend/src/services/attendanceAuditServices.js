import createError from "http-errors";

import {
    countSchoolAttendanceAuditHistory,
    countStudentAttendanceAuditHistory,
    getAttendanceAuditLogsStatisticsByTeacher,
    getAttendanceAuditStatisticsByClass,
    getSchoolAttendanceAuditHistory,
    getSchoolAttendanceAuditHistoryForCSV,
    getSchoolAttendanceAuditLogStatistics,
    getStudentAttendanceAuditHistory
} from "../models/attendance_audit_logsModel.js";

import {
    getStudentById
} from "../models/studentsModel.js";
import { getTeacherById } from "../models/teacherModel.js";

const isValidAuditDate = (date) => {
    if (typeof date !== "string") return false;

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
        return false;
    }

    const [year, month, day] = date.split("-").map(Number);

    const parsedDate = new Date(
        Date.UTC(year, month - 1, day)
    );

    return (
        parsedDate.getUTCFullYear() === year &&
        parsedDate.getUTCMonth() + 1 === month &&
        parsedDate.getUTCDate() === day
    );
};

const escapeCSVValue = (value) => {
    if (value === null || value === undefined) {
        return "";
    }

    let stringValue = String(value);

    // Prevent spreadsheet formula injection.
    if (/^[\t\r ]*[=+\-@]/.test(stringValue)) { 
        stringValue = `'${stringValue}`;
    }

    return `"${stringValue.replace(/"/g, '""')}"`;
};
const isValidDate = (date) => { 
    const parsedDate = new Date(`${date}T00:00:00`);

    return (
        !Number.isNaN(parsedDate.getTime()) &&
        parsedDate.toISOString().slice(0, 10) === date
    );
};
export const getStudentAttendanceAuditHistory_handuller = async (
    student_id,
    page = 1,
    limit = 20,
    teacher
) => {

    if (!teacher || !teacher.id || !teacher.class_name) {
    throw createError(
        401,
        "Authenticated teacher information is required"
    );
}
    // 1. Validate student ID
    if (!Number.isInteger(Number(student_id)) || Number(student_id) < 1) {
        throw createError(400, "Valid student ID is required");
    }

    // 2. Validate pagination
    if (
        !Number.isInteger(Number(page)) ||
        Number(page) < 1 ||
        !Number.isInteger(Number(limit)) ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw createError(400, "Valid page and limit are required");
    }

    // 3. Check whether student exists
    const student = await getStudentById(Number(student_id));

if (!student) {
    throw createError(404, "Student not found");
}

if (student.class_name !== teacher.class_name) {
    throw createError(
        403,
        "You are not authorized to view this student's attendance history"
    );
}

    // 4. Retrieve audit history
    const history = await getStudentAttendanceAuditHistory(
        Number(student_id),
        Number(page),
        Number(limit)
    );
    const totalRecords = await countStudentAttendanceAuditHistory(
    Number(student_id)
);

    return {
        student,
        history,
        pagination: {
    currentPage: Number(page),
    limit: Number(limit),
    totalRecords,
    totalPages: Math.ceil(totalRecords / Number(limit)),
    hasNextPage: Number(page) < Math.ceil(totalRecords / Number(limit)),
    hasPreviousPage: Number(page) > 1
}
    };
};


export const getSchoolAttendanceAuditHistory_handuller = async (
    page = 1,
    limit = 20,
      start_date,
    end_date,
    student_id,
        teacher_id ,
            class_name


) => {

    // 1. Validate pagination
    if (
        !Number.isInteger(Number(page)) ||
        Number(page) < 1 ||
        !Number.isInteger(Number(limit)) ||
        Number(limit) < 1 ||
        Number(limit) > 100
    ) {
        throw createError(400, "Valid page and limit are required");
    }
// Validate start date
if (start_date && !isValidAuditDate(start_date)) {
    throw createError(400, "Invalid start date. Use YYYY-MM-DD");
}

// Validate end date
if (end_date && !isValidAuditDate(end_date)) {
    throw createError(400, "Invalid end date. Use YYYY-MM-DD");
}

// Ensure start date is not after end date
if (start_date && end_date && start_date > end_date) {
    throw createError(400, "Start date cannot be after end date");
}
// Validate student ID when provided
if (
    student_id !== undefined &&
    student_id !== null &&
    student_id !== ""
) {
    if (
        !Number.isInteger(Number(student_id)) ||
        Number(student_id) < 1
    ) {
        throw createError(400, "Valid student ID is required");
    }
}
// Check whether the student exists
if (student_id !== undefined && student_id !== null && student_id !== "") {
    const student = await getStudentById(Number(student_id));

    if (!student) {
        throw createError(404, "Student not found");
    }
}
// Validate teacher ID
if (
    teacher_id !== undefined &&
    teacher_id !== null &&
    teacher_id !== ""
) {
    if (
        !Number.isInteger(Number(teacher_id)) ||
        Number(teacher_id) < 1
    ) {
        throw createError(400, "Valid teacher ID is required");
    }
}
// Check whether the teacher exists
if (
    teacher_id !== undefined &&
    teacher_id !== null &&
    teacher_id !== ""
) {
    const teacher = await getTeacherById(Number(teacher_id));

    if (!teacher) {
        throw createError(404, "Teacher not found");
    }
}
// Validate class name
if (
    class_name !== undefined &&
    class_name !== null &&
    class_name !== ""
) {
    if (
        typeof class_name !== "string" ||
        !class_name.trim()
    ) {
        throw createError(400, "Valid class name is required");
    }
}
    // 2. Get audit history
    const history = await getSchoolAttendanceAuditHistory(
    Number(page),
    Number(limit),
    start_date,
    end_date,
        student_id || null,
            teacher_id || null,
                class_name || null



);

    // 3. Count all audit records
const totalRecords = await countSchoolAttendanceAuditHistory(
    start_date,
    end_date,
        student_id || null,
            teacher_id || null,
                class_name || null



);
    // 4. Return records and pagination
    return {
        history,
        pagination: {
            currentPage: Number(page),
            limit: Number(limit),
            totalRecords,
            totalPages: Math.ceil(totalRecords / Number(limit)),
            hasNextPage: Number(page) < Math.ceil(totalRecords / Number(limit)),
            hasPreviousPage: Number(page) > 1
        }
    };
};


export const getSchoolAttendanceAuditStatistics_handuller = async () => {
    const statistics = await getSchoolAttendanceAuditLogStatistics();

    return statistics;
};


export const getAttendanceAuditStatisticsByTeacher_handuller = async (
    start_date,
    end_date,
        class_name

) => {
    if (start_date && !isValidAuditDate(start_date)) {
    throw createError(400, "Invalid start date. Use YYYY-MM-DD");
}

if (end_date && !isValidAuditDate(end_date)) {
    throw createError(400, "Invalid end date. Use YYYY-MM-DD");
}

if (start_date && end_date && start_date > end_date) {
    throw createError(400, "Start date cannot be after end date");
}
if (class_name !== undefined && class_name !== null) {
    if (
        typeof class_name !== "string" ||
        !class_name.trim()
    ) {
        throw createError(400, "Valid class name is required");
    }
}

    const statistics = await getAttendanceAuditLogsStatisticsByTeacher(
        start_date,
        end_date,
            class_name?.trim() || null

    );

    return statistics;
};

export const getAttendanceAuditStatisticsByClass_handuller = async (
    start_date,
    end_date
) => {

    if (start_date && !isValidAuditDate(start_date)) {
        throw createError(400, "Invalid start date. Use YYYY-MM-DD");
    }

    if (end_date && !isValidAuditDate(end_date)) {
        throw createError(400, "Invalid end date. Use YYYY-MM-DD");
    }

    if (start_date && end_date && start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    const statistics = await getAttendanceAuditStatisticsByClass(
        start_date,
        end_date
    );

    return statistics;
};


export const getSchoolAttendanceAuditHistoryForCSV_handuller = async (req) => {

    const {
        start_date,
        end_date,
        student_id,
        teacher_id,
        class_name
    } = req.query;


    // Validate start date
    if (start_date && !isValidDate(start_date)) {
    throw createError(400, "Invalid start date. Use YYYY-MM-DD");
}

    // Validate end date
   if (end_date && !isValidDate(end_date)) {
    throw createError(400, "Invalid end date. Use YYYY-MM-DD");
}


    // Validate date range
    if (start_date && end_date && start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }


    // Validate student ID
    if (
        student_id &&
        (!Number.isInteger(Number(student_id)) || Number(student_id) <= 0)
    ) {
        throw createError(400, "Invalid student ID");
    }


    // Validate teacher ID
    if (
        teacher_id &&
        (!Number.isInteger(Number(teacher_id)) || Number(teacher_id) <= 0)
    ) {
        throw createError(400, "Invalid teacher ID");
    }


    // Retrieve all matching audit records
    const auditHistory = await getSchoolAttendanceAuditHistoryForCSV(
        start_date,
        end_date,
        student_id,
        teacher_id,
        class_name
    );


    // Define CSV column headers
    const headers = [
        "ID",
        "Attendance ID",
        "Student ID",
        "Student Name",
        "Class Name",
        "Teacher ID",
        "Teacher Name",
        "Old Status",
        "New Status",
        "Changed At"
    ];
    const csvRows = auditHistory.map((record) => {

    return [
        record.id,
        record.attendance_id,
        record.student_id,
        record.student_name,
        record.class_name,
        record.changed_by_teacher_id,
        record.teacher_name,
        record.old_status,
        record.new_status,
        // record.changed_at
        new Date(record.changed_at).toLocaleString("sv-SE", {
    timeZone: "Africa/Lagos"
})
    ];

});
const csvContent = "\uFEFF" + [
    headers.map(escapeCSVValue).join(","),
    ...csvRows.map((row) =>
        row.map(escapeCSVValue).join(",")
    )
].join("\n");

 

   return csvContent; 
 
};