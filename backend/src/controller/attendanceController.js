import {
    exportAdminClassAttendanceCSV_handuller,
    getAdminClassAttendanceReport_handuller,
    getAttendanceByClass_handuller,
    getAttendanceStatisticsByClass_handuller,
    getAttendanceSummaryByClass_handuller,
    getClassAttendanceReport_handuller,
    getClassAttendanceSummaryByDateRange_handuller,
    getDailyClassAttendanceSummary_handuller,
    getSchoolAttendanceSummaryByDateRange_handuller,
    getSchoolDailyAttendanceSummary_handuller,
    getStudentAttendanceHistory_handuller,
    getStudentAttendanceStatistics_handuller,
    getTeacherClassAttendance_handuller,
    getUnmarkedStudentsByClass_handuller,
    markBulkStudentAttendance_handuller,
    markStudentAttendance_handuller
} from "../services/attendanceServices.js";


// ========================================
// TEACHER: MARK ONE STUDENT
// ========================================

export const markStudentAttendanceCont = async (req, res, next) => {
    try {
        const attendance = await markStudentAttendance_handuller(
            req.body,
            req.teacher,
            "teacher"
        );

        return res.status(201).json({
            status: true,
            message: "Student attendance marked successfully",
            data: attendance
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHER: MARK MULTIPLE STUDENTS
// ========================================

export const markBulkStudentAttendanceCont = async (req, res, next) => {
    try {
        const attendance = await markBulkStudentAttendance_handuller(
            req.body,
            req.teacher,
            "teacher"
        );

        return res.status(201).json({
            status: true,
            message: "Students attendance marked successfully",
            total: attendance.length,
            data: attendance
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// ADMIN: MARK ONE STUDENT
// ========================================

export const adminMarkStudentAttendanceCont = async (req, res, next) => {
    try {
        const attendance = await markStudentAttendance_handuller(
            req.body,
            req.admin,
            "admin"
        );

        return res.status(201).json({
            status: true,
            message: "Student attendance marked successfully",
            data: attendance
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// ADMIN: MARK MULTIPLE STUDENTS
// ========================================

export const adminMarkBulkStudentAttendanceCont = async (
    req,
    res,
    next
) => {
    try {
        const attendance = await markBulkStudentAttendance_handuller(
            req.body,
            req.admin,
            "admin"
        );

        return res.status(201).json({
            status: true,
            message: "Students attendance marked successfully",
            total: attendance.length,
            data: attendance
        });

    } catch (error) {
        next(error);
    }
};


// ========================================
// TEACHER: ONE ASSIGNED CLASS ON ONE DATE
// GET /teacher/attendance/class?class_id=&attendance_date=
// ========================================

export const getTeacherClassAttendanceCont = async (req, res, next) => {
    try {
        const { class_id, attendance_date } = req.query;

        const result = await getTeacherClassAttendance_handuller(
            req.teacher,
            class_id,
            attendance_date
        );

        return res.status(200).json({
            status: true,
            message: "Class attendance retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};


export const getAttendanceByClassCont = async (req, res, next) => {
    try {
        const {
            attendance_date,
            page = 1,
            limit = 20
        } = req.query;

        const attendance = await getAttendanceByClass_handuller(
            req.teacher,
            attendance_date,
            page,
            limit
        );

        return res.status(200).json({
            status: true,
            message: "Attendance records retrieved successfully",
            data: attendance
        });
    } catch (error) {
        next(error);
    }
};

export const getAttendanceStatisticsByClassCont = async (
    req,
    res,
    next
) => {
    try {
        const { attendance_date } = req.query;

        const statistics = await getAttendanceStatisticsByClass_handuller(
            req.teacher,
            attendance_date
        );

        return res.status(200).json({
            status: true,
            message: "Attendance statistics retrieved successfully",
            data: statistics
        });
    } catch (error) {
        next(error);
    }
};

export const getAttendanceSummaryByClassCont = async (
    req,
    res,
    next
) => {
    try {
        const { attendance_date } = req.query;

        const summary = await getAttendanceSummaryByClass_handuller(
            req.teacher,
            attendance_date
        );

        return res.status(200).json({
            status: true,
            message: "Attendance summary retrieved successfully",
            data: summary
        });
    } catch (error) {
        next(error);
    }
};

export const getUnmarkedStudentsByClassCont = async (req, res, next) => {
    try {
        const { attendance_date, page = 1, limit = 20 } = req.query;

        const result = await getUnmarkedStudentsByClass_handuller(
            req.teacher,
            attendance_date,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            status: true,
            message: "Unmarked students retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const getStudentAttendanceHistoryCont = async (req, res, next) => {
    try {
        const { student_id } = req.params;

        const {
            start_date,
            end_date,
            page = 1,
            limit = 20
        } = req.query;

        const result = await getStudentAttendanceHistory_handuller(
            student_id,
            req.teacher,
            start_date,
            end_date,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            status: true,
            message: "Student attendance history retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const getClassAttendanceReportCont = async (req, res, next) => {
    try {
        const {
            start_date,
            end_date,
            page = 1,
            limit = 20
        } = req.query;

        const result = await getClassAttendanceReport_handuller(
            req.teacher,
            start_date,
            end_date,
            Number(page),
            Number(limit)
        );

        return res.status(200).json({
            status: true,
            message: "Class attendance report retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const getStudentAttendanceStatisticsCont = async (req, res, next) => {
    try {
        const { student_id } = req.params;

        const { start_date, end_date } = req.query;

        const result = await getStudentAttendanceStatistics_handuller(
            student_id,
            req.teacher,
            start_date,
            end_date
        );

        return res.status(200).json({
            status: true,
            message: "Student attendance statistics retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const getClassAttendanceSummaryByDateRangeCont = async (
    req,
    res,
    next
) => {
    try {
        const { start_date, end_date } = req.query;

        const summary = await getClassAttendanceSummaryByDateRange_handuller(
            req.teacher,
            start_date,
            end_date
        );

        res.status(200).json({
            status: true,
            message: "Class attendance summary retrieved successfully",
            data: summary
        });
    } catch (error) {
        next(error);
    }
};

export const getDailyClassAttendanceSummaryCont = async (
    req,
    res,
    next
) => {
    try {
        const { start_date, end_date } = req.query;

        const dailySummary = await getDailyClassAttendanceSummary_handuller(
            req.teacher,
            start_date,
            end_date
        );

        res.status(200).json({
            status: true,
            message: "Daily class attendance summary retrieved successfully",
            data: dailySummary
        });
    } catch (error) {
        next(error);
    }
};

export const getSchoolAttendanceSummaryByDateRangeCont = async (
    req,
    res,
    next
) => {
    try {
        const { start_date, end_date } = req.query;

        const summary = await getSchoolAttendanceSummaryByDateRange_handuller(
            start_date,
            end_date
        );

        res.status(200).json({
            status: true,
            message: "School attendance summary retrieved successfully",
            data: summary
        });
    } catch (error) {
        next(error);
    }
};


export const getAdminClassAttendanceReportCont = async (req, res, next) => {
    try {
        const { class_name, attendance_date } = req.query;

        const report = await getAdminClassAttendanceReport_handuller(
            class_name,
            attendance_date
        );

        res.status(200).json({
            status: true,
            message: "Admin class attendance report retrieved successfully",
            data: report
        });

    } catch (error) {
        next(error);
    }
};


export const exportAdminClassAttendanceCSVCont = async (
    req,
    res,
    next
) => {
    try {
        const csvContent =
            await exportAdminClassAttendanceCSV_handuller(req);

        res.setHeader(
            "Content-Type",
            "text/csv; charset=utf-8"
        );

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="class_attendance_report.csv"'
        );

        res.status(200).send(csvContent);

    } catch (error) {
        next(error);
    }
};

export const getSchoolDailyAttendanceSummaryCont = async (
    req,
    res,
    next
) => {
    try {
        const { attendance_date } = req.query;

        const summary = await getSchoolDailyAttendanceSummary_handuller(
            attendance_date
        );

        return res.status(200).json({
            status: true,
            message: "School daily attendance summary retrieved successfully",
            data: summary
        });

    } catch (error) {
        next(error);
    }
};