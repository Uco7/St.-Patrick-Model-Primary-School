import {
    CreateStudents_handuller,
    deleteStudent_handuler,
    getAllStudents_handuller,
    getMonthlyRegisteredStudentStatistics_handuller,
    getMyAttendance_handuller,
    getRecentRegisteredStudents_handuller,
    getStudentAcademicPeriods_handuller,
    getStudentAgeStatistics_handuller,
    getStudentById_handuller,
    getStudentGenderStatistics_handuller,
    getStudentProfile_handuller,
    getStudentsByClassStatistics_handuller,
    studentLogin_handuller,
    updateStudent_handuller
} from "../services/studentsServices.js";


const studentCookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    path: "/"
};


// ========================================
// REGISTER STUDENT
// ========================================

export const registerStudents = async (req, res, next) => {

    try {

        const student = await CreateStudents_handuller(req.body);

        return res.status(201).json({

            status: true,

            message: "Student created successfully",

            data: student

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// GET ALL STUDENTS
// ========================================

export const getAllStudents = async (req, res, next) => {

    try {

        const { page, limit } = req.query;

        const allStudents = await getAllStudents_handuller(
            page,
            limit
        );

        return res.status(200).json({

            status: true,

            message: "Students data fetched successfully",

            data: allStudents

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// GET STUDENT BY ID
// ========================================

export const getStudentById = async (req, res, next) => {

    try {

        const result = await getStudentById_handuller(
            req.params.id
        );

        return res.status(200).json({

            status: true,

            message: "Student record retrieved successfully",

            data: result

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// UPDATE STUDENT
// ========================================

export const updateStudentCont = async (req, res, next) => {

    try {

        const updatedStudent = await updateStudent_handuller(
            req.params.id,
            req.body
        );

        return res.status(200).json({

            status: true,

            message: "Student record updated successfully",

            data: updatedStudent

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// DELETE STUDENT
// ========================================

export const deleteStudentCont = async (req, res, next) => {

    try {

        const deleted = await deleteStudent_handuler(
            req.params.id
        );

        return res.status(200).json({

            status: true,

            message: "Student record deleted successfully",

            data: deleted

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENTS BY CLASS STATISTICS
// ========================================

export const getStudentsByClassStatisticsCont = async (
    req,
    res,
    next
) => {

    try {

        const statistics =
            await getStudentsByClassStatistics_handuller();

        return res.status(200).json({

            status: true,

            message: "Students by class statistics retrieved successfully",

            data: statistics

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT GENDER STATISTICS
// ========================================

export const getStudentGenderStatisticsCont = async (
    req,
    res,
    next
) => {

    try {

        const statistics =
            await getStudentGenderStatistics_handuller();

        return res.status(200).json({

            status: true,

            message: "Student gender statistics retrieved successfully",

            data: statistics

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// MONTHLY STUDENT STATISTICS
// ========================================

export const getMonthlyStudentStatisticsCont = async (
    req,
    res,
    next
) => {

    try {

        const statistics =
            await getMonthlyRegisteredStudentStatistics_handuller();

        return res.status(200).json({

            status: true,

            message: "Monthly student enrollment statistics retrieved successfully",

            data: statistics

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT AGE STATISTICS
// ========================================

export const getStudentAgeStatisticsCont = async (
    req,
    res,
    next
) => {

    try {

        const statistics =
            await getStudentAgeStatistics_handuller();

        return res.status(200).json({

            status: true,

            message: "Student age statistics retrieved successfully",

            data: statistics

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// RECENT REGISTERED STUDENTS
// ========================================

export const getRecentRegisteredStudentsCont = async (
    req,
    res,
    next
) => {

    try {

        const students =
            await getRecentRegisteredStudents_handuller();

        return res.status(200).json({

            status: true,

            message: "Recent students retrieved successfully",

            data: students

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT LOGIN (sets an httpOnly cookie)
// ========================================

export const studentLoginCont = async (req, res, next) => {

    try {

        const { admission_number } = req.body;

        const result = await studentLogin_handuller(
            admission_number
        );

        res.cookie("studentToken", result.token, {
            ...studentCookieOptions,
            maxAge: 24 * 60 * 60 * 1000
        });

        return res.status(200).json({

            status: true,

            message: "Student login successful",

            data: {
                student: result.student
            }

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT LOGOUT
// ========================================

export const studentLogoutCont = async (req, res, next) => {

    try {

        res.clearCookie("studentToken", studentCookieOptions);

        return res.status(200).json({

            status: true,

            message: "Student logged out successfully"

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT PROFILE
// ========================================

export const getStudentProfileCont = async (
    req,
    res,
    next
) => {

    try {

        const student = await getStudentProfile_handuller(
            req.student.id
        );

        return res.status(200).json({

            status: true,

            message: "Student profile retrieved successfully",

            data: student

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT PORTAL: MY ATTENDANCE
// GET /student/attendance?start_date=&end_date=
// ========================================

export const getMyAttendanceCont = async (req, res, next) => {

    try {

        const { start_date, end_date } = req.query;

        const attendance = await getMyAttendance_handuller(
            req.student.id,
            start_date,
            end_date
        );

        return res.status(200).json({

            status: true,

            message: "Attendance retrieved successfully",

            data: attendance

        });

    } catch (error) {

        next(error);
    }
};


// ========================================
// STUDENT PORTAL: ACADEMIC PERIODS
// GET /student/academic-periods
// ========================================

export const getStudentAcademicPeriodsCont = async (
    req,
    res,
    next
) => {

    try {

        const periods = await getStudentAcademicPeriods_handuller();

        return res.status(200).json({

            status: true,

            message: "Academic periods retrieved successfully",

            data: periods

        });

    } catch (error) {

        next(error);
    }
};