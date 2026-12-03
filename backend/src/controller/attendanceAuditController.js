import {
    getAttendanceAuditStatisticsByClass_handuller,
    getAttendanceAuditStatisticsByTeacher_handuller,
    getSchoolAttendanceAuditHistory_handuller,
    getSchoolAttendanceAuditHistoryForCSV_handuller,
    getSchoolAttendanceAuditStatistics_handuller,
    getStudentAttendanceAuditHistory_handuller
} from "../services/attendanceAuditServices.js";

export const getStudentAttendanceAuditHistoryCont = async (
    req,
    res,
    next
) => {
    try {
        const { student_id } = req.params;

        const {
            page = 1,
            limit = 20
        } = req.query;

      const result = await getStudentAttendanceAuditHistory_handuller(
    student_id,
    Number(page),
    Number(limit),
    req.teacher
);

        return res.status(200).json({
            status: true,
            message: "Student attendance audit history retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};


export const getSchoolAttendanceAuditHistoryCont = async (
    req,
    res,
    next
) => {
    try {
        const {
            page = 1,
            limit = 20,
            start_date,
            end_date,
                student_id,
                    teacher_id,
                        class_name



        } = req.query;

        const result = await getSchoolAttendanceAuditHistory_handuller(
            Number(page),
            Number(limit),
            start_date,
              end_date,
                  student_id,
                      teacher_id,
                          class_name



        );

        return res.status(200).json({
            status: true,
            message: "School attendance audit history retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};

export const getSchoolAttendanceAuditStatisticsCont = async (
    req,
    res,
    next
) => {
    try {
        const result = await getSchoolAttendanceAuditStatistics_handuller();
        return res.status(200).json({
    status: true,
    message: "School attendance audit statistics retrieved successfully",
    data: result
});

    } catch (error) {
        next(error);
    }
};

export const getAttendanceAuditStatisticsByTeacherCont = async (
    req,
    res,
    next
) => {
    try {
        const { start_date, end_date,    class_name
 } = req.query;
        const result = await getAttendanceAuditStatisticsByTeacher_handuller(
            start_date, 
            end_date,  
              class_name
);
        return res.status(200).json({
    status: true,
    message: "Attendance audit statistics by teacher retrieved successfully",
    data: result
});

    } catch (error) {
        next(error);
    }
};

export const getAttendanceAuditStatisticsByClassCont = async (
    req,
    res,
    next
) => {
    try {
        const { start_date, end_date } = req.query;

        const result = await getAttendanceAuditStatisticsByClass_handuller(
            start_date,
            end_date
        );

        return res.status(200).json({
            status: true,
            message: "Attendance audit statistics by class retrieved successfully",
            data: result
        });

    } catch (error) {
        next(error);
    }
};
export const exportSchoolAttendanceAuditCSVCont = async (req, res, next) => {

    try {

        const csvContent = await getSchoolAttendanceAuditHistoryForCSV_handuller(req);

        res.setHeader("Content-Type", "text/csv; charset=utf-8");

        res.setHeader(
            "Content-Disposition",
            'attachment; filename="school_attendance_audit.csv"'
        );

        res.status(200).send(csvContent);

    } catch (error) {

        next(error);

    }

};