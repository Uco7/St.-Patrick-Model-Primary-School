import { countAttendanceByClass, countStudentAttendanceHistory,
    countUnmarkedStudentsByClass, getAdminClassAttendanceReport, getAttendanceByClass,
    getAttendanceStatisticsByClass, getAttendanceSummaryByClass,
    getClassAttendanceReport, getClassAttendanceSummaryByDateRange,
    getDailyClassAttendanceSummary, getSchoolAttendanceSummaryByDateRange,
    getSchoolDailyAttendanceSummary,
    getStudentAttendanceHistory, getStudentAttendanceStatistics,
    getUnmarkedStudentsByClass, markBulkStudentAttendance, markStudentAttendance } from "../models/attendanceModel.js";
import { countStudentsByClass, getStudentById } from "../models/studentsModel.js";
import createError from "http-errors";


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

const isValidAttendanceDate = (date) => {
    if (typeof date !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(date)) {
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

const getTodayInNigeria = () => {
    const dateParts = new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Lagos",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
    }).formatToParts(new Date());

    const year = dateParts.find(part => part.type === "year").value;
    const month = dateParts.find(part => part.type === "month").value;
    const day = dateParts.find(part => part.type === "day").value;

    return `${year}-${month}-${day}`;
};

const isFutureAttendanceDate = (date) => {
    const todayDate = getTodayInNigeria();

    return date > todayDate;
};


// ========================================
// TEACHER CLASS ACCESS
// teachers.class_name is now an array, so access is decided by the
// teacher's active class assignments (class_id), not by class name.
// ========================================

const getAssignedClassIds = (teacher) => [
    ...new Set(
        (teacher?.class_assignments || [])
            .map((assignment) => Number(assignment.class_id))
            .filter((id) => Number.isInteger(id) && id > 0)
    )
];

const teacherOwnsStudent = (teacher, student) =>
    getAssignedClassIds(teacher).includes(Number(student.class_id));


export const markStudentAttendance_handuller = async (
    attendance,
    actor,
    actorType
) => {
    const {
        student_id,
        attendance_date,
        status
    } = attendance;

    // 1. Validate the person marking attendance
    if (!actor?.id || !["teacher", "admin"].includes(actorType)) {
        throw createError(401, "Invalid attendance authorization");
    }

    // 2. Validate attendance information
    if (!student_id || !attendance_date || !status) {
        throw createError(
            400,
            "Student ID, attendance date and status are required"
        );
    }

    if (
        !Number.isInteger(Number(student_id)) ||
        Number(student_id) <= 0
    ) {
        throw createError(400, "Invalid student ID");
    }

    if (!["present", "absent", "late"].includes(status)) {
        throw createError(400, "Invalid attendance status");
    }

    if (!isValidAttendanceDate(attendance_date)) {
        throw createError(
            400,
            "Invalid attendance date. Provide a valid date in YYYY-MM-DD format"
        );
    }

    if (isFutureAttendanceDate(attendance_date)) {
        throw createError(400, "Future attendance dates are not allowed");
    }

    // 3. Find the student
    const student = await getStudentById(Number(student_id));

    if (!student) {
        throw createError(404, "Student not found");
    }

    // 4. Teachers can only mark their assigned classes
    if (actorType === "teacher" && !teacherOwnsStudent(actor, student)) {
        throw createError(
            403,
            "You can only mark attendance for students in your assigned classes"
        );
    }

    // 5. Prepare the person marking attendance
    const attendanceData = {
        student_id: Number(student_id),
        teacher_id: actorType === "teacher" ? actor.id : null,
        admin_id: actorType === "admin" ? actor.id : null,
        attendance_date,
        status
    };

    // 6. Save attendance
    return await markStudentAttendance(attendanceData);
};


export const markBulkStudentAttendance_handuller = async (
    attendance,
    actor,
    actorType
) => {
    const {
        attendance_date,
        students
    } = attendance;

    // 1. Validate the person marking attendance
    if (!actor?.id || !["teacher", "admin"].includes(actorType)) {
        throw createError(401, "Invalid attendance authorization");
    }

    // 2. Validate attendance information
    if (!attendance_date || !students) {
        throw createError(
            400,
            "Attendance date and students are required"
        );
    }

    if (!isValidAttendanceDate(attendance_date)) {
        throw createError(
            400,
            "Invalid attendance date. Provide a valid date in YYYY-MM-DD format"
        );
    }

    if (isFutureAttendanceDate(attendance_date)) {
        throw createError(400, "Future attendance dates are not allowed");
    }

    if (!Array.isArray(students) || students.length === 0) {
        throw createError(
            400,
            "Students must be a non-empty array"
        );
    }

    // 3. Validate student IDs and statuses
    for (const student of students) {
        const { student_id, status } = student;

        if (
            !Number.isInteger(Number(student_id)) ||
            Number(student_id) <= 0
        ) {
            throw createError(400, "Invalid student ID");
        }

        if (!["present", "absent", "late"].includes(status)) {
            throw createError(400, "Invalid attendance status");
        }
    }

    const studentIds = students.map(
        student => Number(student.student_id)
    );

    // 4. Prevent duplicate student IDs
    if (new Set(studentIds).size !== studentIds.length) {
        throw createError(400, "Duplicate student IDs are not allowed");
    }

    // 5. Verify every student exists and check class permissions
    let selectedClassId = null;

    for (const studentId of studentIds) {
        const student = await getStudentById(studentId);

        if (!student) {
            throw createError(
                404,
                `Student with ID ${studentId} not found`
            );
        }

        // Teachers can only mark their assigned classes
        if (actorType === "teacher" && !teacherOwnsStudent(actor, student)) {
            throw createError(
                403,
                "You can only mark attendance for students in your assigned classes"
            );
        }

        // Prevent one bulk request from mixing different classes
        if (selectedClassId === null) {
            selectedClassId = student.class_id;
        } else if (selectedClassId !== student.class_id) {
            throw createError(
                400,
                "Bulk attendance can only be marked for one class at a time"
            );
        }
    }

    // 6. Prepare attendance records
    const attendanceRecords = students.map(student => ({
        student_id: Number(student.student_id),
        teacher_id: actorType === "teacher" ? actor.id : null,
        admin_id: actorType === "admin" ? actor.id : null,
        attendance_date,
        status: student.status
    }));

    // 7. Save all attendance records
    return await markBulkStudentAttendance(attendanceRecords);
};


// ========================================
// TEACHER: ONE ASSIGNED CLASS ON ONE DATE
// Every student in the class, with their status (null = not marked).
// ========================================

export const getTeacherClassAttendance_handuller = async (
    teacher,
    class_id,
    attendance_date
) => {
    if (!Number.isInteger(Number(class_id)) || Number(class_id) < 1) {
        throw createError(400, "A valid class ID is required");
    }

    if (!attendance_date || !isValidAttendanceDate(attendance_date)) {
        throw createError(
            400,
            "Attendance date must be a valid date in YYYY-MM-DD format"
        );
    }

    const assignment = (teacher?.class_assignments || []).find(
        (item) => Number(item.class_id) === Number(class_id)
    );

    if (!assignment) {
        throw createError(403, "You are not assigned to this class");
    }

    const report = await getAdminClassAttendanceReport(
        assignment.class_name,
        attendance_date
    );

    return {
        class_id: Number(class_id),
        class_name: assignment.class_name,
        attendance_date,
        students: report.map((record) => ({
            student_id: record.student_id,
            admission_number: record.admission_number,
            full_name: record.full_name,
            gender: record.gender,
            status: record.status === "not marked" ? null : record.status
        }))
    };
};


export const getAttendanceByClass_handuller = async (
    teacher,
    attendance_date,
    page = 1,
    limit = 20
) => {
    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date)) {
        throw createError(400, "Attendance date must use YYYY-MM-DD format");
    }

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

    const attendance = await getAttendanceByClass(
        teacher.class_name,
        attendance_date,
        page,
        limit
    );

    const total = await countAttendanceByClass(
        teacher.class_name,
        attendance_date
    );

    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        attendance
    };
};

export const getAttendanceStatisticsByClass_handuller = async (
    teacher,
    attendance_date
) => {
    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date)) {
        throw createError(400, "Attendance date must use YYYY-MM-DD format");
    }

    const statistics = await getAttendanceStatisticsByClass(
        teacher.class_name,
        attendance_date
    );

    return statistics.map(item => ({
        status: item.status,
        total: Number(item.total)
    }));
};

export const getAttendanceSummaryByClass_handuller = async (
    teacher,
    attendance_date
) => {
    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date)) {
        throw createError(400, "Attendance date must use YYYY-MM-DD format");
    }

    const summary = await getAttendanceSummaryByClass(
        teacher.class_name,
        attendance_date
    );

    const summaryData = {};

    for (const key in summary) {
        summaryData[key] = Number(summary[key]);
    }

    return summaryData;
};

export const getUnmarkedStudentsByClass_handuller = async (
    teacher,
    attendance_date,
    page = 1,
    limit = 20
) => {
    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(attendance_date)) {
        throw createError(400, "Attendance date must use YYYY-MM-DD format");
    }

    if (!Number.isInteger(page) || page < 1) {
        throw createError(400, "Page must be a positive integer");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw createError(400, "Limit must be between 1 and 100");
    }

    const unmarkedStudents = await getUnmarkedStudentsByClass(
        teacher.class_name,
        attendance_date,
        page,
        limit
    );

    const total = await countUnmarkedStudentsByClass(
        teacher.class_name,
        attendance_date
    );

    return {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        unmarkedStudents
    };
};

export const getStudentAttendanceHistory_handuller = async (
    student_id,
    teacher,
    start_date,
    end_date,
    page = 1,
    limit = 20
) => {
    if (!Number.isInteger(Number(student_id)) || Number(student_id) < 1) {
        throw createError(400, "Valid student ID is required");
    }

    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    if (!Number.isInteger(page) || page < 1) {
        throw createError(400, "Page must be a positive integer");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw createError(400, "Limit must be between 1 and 100");
    }

    const student = await getStudentById(Number(student_id));

    if (!student) {
        throw createError(404, "Student not found");
    }

    if (!teacherOwnsStudent(teacher, student)) {
        throw createError(403, "You cannot access another class's student");
    }

    const attendance = await getStudentAttendanceHistory(
        Number(student_id),
        start_date,
        end_date,
        page,
        limit
    );

    const total = await countStudentAttendanceHistory(
        Number(student_id),
        start_date,
        end_date
    );

    return {
        start_date,
        end_date,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        attendance
    };
};

export const getStudentAttendanceStatistics_handuller = async (
    student_id,
    teacher,
    start_date,
    end_date
) => {
    if (!Number.isInteger(Number(student_id)) || Number(student_id) < 1) {
        throw createError(400, "Valid student ID is required");
    }

    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    const student = await getStudentById(Number(student_id));

    if (!student) {
        throw createError(404, "Student not found");
    }

    if (!teacherOwnsStudent(teacher, student)) {
        throw createError(403, "You cannot access another class's student");
    }

    const statistics = await getStudentAttendanceStatistics(
        Number(student_id),
        start_date,
        end_date
    );

    const totalDays = Number(statistics.total_days);
    const presentDays = Number(statistics.present_days);
    const absentDays = Number(statistics.absent_days);
    const lateDays = Number(statistics.late_days);

    const attendancePercentage = totalDays === 0
        ? 0
        : Number(
            (((presentDays + lateDays) / totalDays) * 100).toFixed(2)
        );

    return {
        start_date,
        end_date,
        total_days: totalDays,
        present_days: presentDays,
        absent_days: absentDays,
        late_days: lateDays,
        attendance_percentage: attendancePercentage
    };
};

export const getClassAttendanceReport_handuller = async (
    teacher,
    start_date,
    end_date,
    page = 1,
    limit = 20
) => {
    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    if (!Number.isInteger(page) || page < 1) {
        throw createError(400, "Page must be a positive integer");
    }

    if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        throw createError(400, "Limit must be between 1 and 100");
    }

    const report = await getClassAttendanceReport(
        teacher.class_name,
        start_date,
        end_date,
        page,
        limit
    );

    const total = await countStudentsByClass(teacher.class_name);

    const attendance = report.map((student) => {
        const totalDays = Number(student.total_days);
        const presentDays = Number(student.present_days);
        const absentDays = Number(student.absent_days);
        const lateDays = Number(student.late_days);

        const attendancePercentage = totalDays === 0
            ? 0
            : Number(
                (((presentDays + lateDays) / totalDays) * 100).toFixed(2)
            );

        return {
            student_id: student.student_id,
            admission_number: student.admission_number,
            full_name: student.full_name,
            total_days: totalDays,
            present_days: presentDays,
            absent_days: absentDays,
            late_days: lateDays,
            attendance_percentage: attendancePercentage
        };
    });

    return {
        start_date,
        end_date,
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        attendance
    };
};

export const getClassAttendanceSummaryByDateRange_handuller = async (
    teacher,
    start_date,
    end_date
) => {
    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    const summary = await getClassAttendanceSummaryByDateRange(
        teacher.class_name,
        start_date,
        end_date
    );

    const totalAttendanceRecords = Number(summary.total_attendance_records);
    const presentRecords = Number(summary.present_records);
    const lateRecords = Number(summary.late_records);

    const attendancePercentage = totalAttendanceRecords > 0
        ? Number(
            (((presentRecords + lateRecords) / totalAttendanceRecords) * 100).toFixed(2)
        )
        : 0;

    return {
        start_date,
        end_date,
        total_students: Number(summary.total_students),
        total_attendance_records: totalAttendanceRecords,
        present_records: presentRecords,
        absent_records: Number(summary.absent_records),
        late_records: lateRecords,
        attendance_percentage: attendancePercentage
    };
};

export const getDailyClassAttendanceSummary_handuller = async (
    teacher,
    start_date,
    end_date
) => {
    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    const dailySummary = await getDailyClassAttendanceSummary(
        teacher.class_name,
        start_date,
        end_date
    );

    return dailySummary.map((record) => {
        const totalStudents = Number(record.total_students);
        const totalRecords = Number(record.total_records);
        const presentRecords = Number(record.present_records);
        const absentRecords = Number(record.absent_records);
        const lateRecords = Number(record.late_records);
        const unmarkedRecords = Number(record.unmarked_records);

        const attendancePercentage = totalStudents > 0
            ? Number(
                (
                    ((presentRecords + lateRecords) / totalStudents) * 100
                ).toFixed(2)
            )
            : 0;

        return {
            attendance_date: record.attendance_date,
            total_students: totalStudents,
            total_records: totalRecords,
            present_records: presentRecords,
            absent_records: absentRecords,
            late_records: lateRecords,
            unmarked_records: unmarkedRecords,
            attendance_percentage: attendancePercentage
        };
    });
};

export const getSchoolAttendanceSummaryByDateRange_handuller = async (
    start_date,
    end_date
) => {
    if (!start_date || !end_date) {
        throw createError(400, "Start date and end date are required");
    }

    if (
        !/^\d{4}-\d{2}-\d{2}$/.test(start_date) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(end_date)
    ) {
        throw createError(400, "Dates must use YYYY-MM-DD format");
    }

    if (start_date > end_date) {
        throw createError(400, "Start date cannot be after end date");
    }

    const summary = await getSchoolAttendanceSummaryByDateRange(
        start_date,
        end_date
    );

    const totalStudents = Number(summary.total_students);
    const presentRecords = Number(summary.present_records);
    const lateRecords = Number(summary.late_records);

    const attendancePercentage = totalStudents > 0
        ? Number(
            (((presentRecords + lateRecords) / totalStudents) * 100).toFixed(2)
        )
        : 0;

    return {
        start_date,
        end_date,
        total_students: totalStudents,
        total_attendance_records: Number(summary.total_attendance_records),
        present_records: presentRecords,
        absent_records: Number(summary.absent_records),
        late_records: lateRecords,
        unmarked_records: Number(summary.unmarked_records),
        attendance_percentage: attendancePercentage
    };
};


export const getAdminClassAttendanceReport_handuller = async (
    class_name,
    attendance_date
) => {
    if (!class_name || !attendance_date) {
        throw createError(400, "Class name and attendance date are required");
    }

    if (!isValidAttendanceDate(attendance_date)) {
        throw createError(400, "Invalid attendance date");
    }

    const report = await getAdminClassAttendanceReport(
        class_name,
        attendance_date
    );

    return report;
};

export const exportAdminClassAttendanceCSV_handuller = async (req) => {
    const { class_name, attendance_date } = req.query;

    if (!class_name || !class_name.trim()) {
        throw createError(400, "Class name is required");
    }

    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!isValidAttendanceDate(attendance_date)) {
        throw createError(400, "Invalid attendance date. Use YYYY-MM-DD");
    }

    const report = await getAdminClassAttendanceReport(
        class_name.trim(),
        attendance_date
    );

    const headers = [
        "Student ID",
        "Admission Number",
        "Student Name",
        "Gender",
        "Class Name",
        "Attendance ID",
        "Teacher ID",
        "Attendance Date",
        "Status"
    ];

    const csvRows = report.map((record) => [
        record.student_id,
        record.admission_number,
        record.full_name,
        record.gender,
        record.class_name,
        record.attendance_id,
        record.teacher_id,
        attendance_date,
        record.status
    ]);

    const csvContent = "\uFEFF" + [
        headers.map(escapeCSVValue).join(","),
        ...csvRows.map((row) =>
            row.map(escapeCSVValue).join(",")
        )
    ].join("\n");

    return csvContent;
};

export const getSchoolDailyAttendanceSummary_handuller = async (
    attendance_date
) => {
    if (!attendance_date) {
        throw createError(400, "Attendance date is required");
    }

    if (!isValidAttendanceDate(attendance_date)) {
        throw createError(400, "Invalid attendance date");
    }

    const summary = await getSchoolDailyAttendanceSummary(
        attendance_date
    );

    const totalStudents = Number(summary.total_students);
    const presentRecords = Number(summary.present_records);
    const absentRecords = Number(summary.absent_records);
    const lateRecords = Number(summary.late_records);
    const unmarkedRecords = Number(summary.unmarked_records);

    const attendancePercentage = totalStudents > 0
        ? Number(
            (((presentRecords + lateRecords) / totalStudents) * 100).toFixed(2)
        )
        : 0;

    return {
        attendance_date,
        total_students: totalStudents,
        total_attendance_records: Number(summary.total_attendance_records),
        present_records: presentRecords,
        absent_records: absentRecords,
        late_records: lateRecords,
        unmarked_records: unmarkedRecords,
        attendance_percentage: attendancePercentage
    };
};