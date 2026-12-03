
import api from "../api";

// Get today's school-wide attendance summary
export const getSchoolAttendanceSummary = async (date) => {
    const response = await api.get(
        "/admin/view/school/summary",
        {
            params: {
                start_date: date,
                end_date: date
            }
        }
    );

    return response.data;
};

// Get daily school-wide attendance summary
export const getDailyAttendanceSummary = async (attendance_date) => {
    const response = await api.get(
        "/admin/daily/school/summary",
        {
            params: {
                attendance_date
            }
        }
    );

    return response.data;
};

// Get all students in a class and their attendance for a date
export const getAdminClassAttendanceReport = async (
    class_name,
    attendance_date
) => {
    const response = await api.get(
        "/admin/class/attendance/report",
        {
            params: {
                class_name,
                attendance_date
            }
        }
    );

    return response.data;
};

// Mark one student's attendance
export const markAdminStudentAttendance = async (attendance) => {
    const response = await api.post(
        "/admin/mark-attendance",
        attendance
    );

    return response.data;
};

// Mark multiple students' attendance
export const markAdminBulkStudentAttendance = async (attendanceRecords) => {
    const response = await api.post(
        "/admin/mark-bulk-attendance",
        attendanceRecords
    );

    return response.data;
};
