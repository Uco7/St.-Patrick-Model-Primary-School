// import exprees from  "express";
// import dotenv from "dotenv";
// // import connectDb from "./src/db/st_db.js"
// import createStudentsModels from "./src/models/studentsModel.js";
// import { createAttendanceAuditTable } from "./src/models/attendance_audit_logsModel.js";
// import studentPostRoute from "./src/routes/studentsPostRoute.js";
// import studentsGetRoute from "./src/routes/studentsGetRoutes.js"
// import errorMildleware from "./src/mildleware/errorMildleware.js";
// import createAdmin_model from "./src/models/adminModel.js";
// import { createTeachersTable } from "./src/models/teacherModel.js";
// import adminPostRoute from "./src/routes/adminPostROute.js";
// import adminGetRoute from "./src/routes/adminGetRoute.js";
// import teachersPostRoute from "./src/routes/teachersPostRoute.js"
// import teachersGetRoute from "./src/routes/teachersGetRoute.js"
// import { createAttendanceTable } from "./src/models/attendanceModel.js";
// import attendancePostRoutes from "./src/routes/attendancePostRoutes.js";
// import attendanceGetRoutes from "./src/routes/attendanceGetRoute.js";
// import attendanceAuditGetRoute from "./src/routes/attendanceAuditGetRoutes.js"
// import {createAcademicPeriodsTable} from "./src/models/academic_periodsModel.js"
// import {createSubjectsTable} from "./src/models/subjectsModel.js";
// import {createClassSubjectsTable} from "./src/models/class_subjectsModel.js"
// import {createStudentResultsTable} from "./src/models/student_resultsModel.js"
// import { createStudentReportCommentsTable} from "./src/models/student_report_commentsModel.js";
// import {
//     createStudentResultSubmissionsTable} from "./src/models/student_result_submissionsModel.js";
//     import { createStudentPromotionsTable } from "./src/models/studentPromotionsModel.js";
//     import  classesRoutes from "./src/routes/classesRoutes.js"
//     import {
//         createStudentGraduationsTable
//     } from "./src/models/studentGraduationsModel.js";
//     import subjectsRoute from "./src/routes/subjectsRoute.js";

// import {
//     createClassesTable,
//     createSchoolClasses
// } from "./src/models/classesModel.js";
// import publicRoute from "./src/routes/publicRoutes.js"
//     import cors from "cors";
//     import cookieParser from "cookie-parser";
    
//     dotenv.config();
//     console.log("Current environment:", process.env.NODE_ENV);

//     const app=exprees();
//     const PORT=process.env.PORT||3000

// app.use(cors({
//     origin: [
//         "http://localhost:5173",
//         "http://127.0.0.1:5173"
//     ],
//     methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
//     allowedHeaders: ["Content-Type", "Authorization"],
//         credentials: true

// }));

// app.use(exprees.json());
// app.use(cookieParser())
// app.get("/api/v1/health", (req, res) => {
//     res.status(200).json({
//         status: true,
//         message: "St. Patrick School API is running"
//     });
// });

// app.use("/api/v1",adminPostRoute)
// app.use("/api/v1",adminGetRoute)
// app.use("/api/v1",teachersPostRoute)
// app.use("/api/v1",attendancePostRoutes)
// app.use("/api/v1",attendanceGetRoutes)
// app.use("/api/v1",teachersGetRoute)
// app.use("/api/v1",studentPostRoute)
// app.use("/api/v1",studentsGetRoute);
// app.use("/api/v1",attendanceAuditGetRoute);
// app.use("/api/v1", classesRoutes);

// app.use("/api/v1", subjectsRoute);
// app.use("/api/v1", publicRoute);

// // 1. Classes must exist before students and class assignments.
// await createClassesTable();
// await createSchoolClasses();

// // 2. Core accounts.
// await createAdmin_model();
// await createTeachersTable();

// // 3. Academic structure.
// await createAcademicPeriodsTable();
// await createSubjectsTable();

// // 4. Students depend on the classes table.
// await createStudentsModels();

// // 5. Attendance depends on students.
// await createAttendanceTable();
// await createAttendanceAuditTable();

// // 6. Teacher assignments depend on classes, subjects and teachers.
// await createClassSubjectsTable();

// // 7. Results depend on students, teachers, academic periods and class subjects.
// await createStudentResultsTable();
// await createStudentResultSubmissionsTable();

// // 8. Other student-related tables.
// await createStudentReportCommentsTable();
// await createStudentPromotionsTable();
// await createStudentGraduationsTable();

// createClassesTable()
//     createSchoolClasses()
// app.use((req,res,next)=>{
//     const error=new Error("page not  found")
//     error.statusCode=404
//     next(error)
// })
// app.use(errorMildleware)

// app.listen(PORT,()=>{
// console.log(`http://localhost:${PORT}`)
// })





import express from "express";
import dotenv from "dotenv";
import cors from "cors";
import cookieParser from "cookie-parser";

// Database models
import createStudentsModels from "./src/models/studentsModel.js";
import { createAttendanceAuditTable } from "./src/models/attendance_audit_logsModel.js";
import createAdmin_model from "./src/models/adminModel.js";
import { createTeachersTable } from "./src/models/teacherModel.js";
import { createAttendanceTable } from "./src/models/attendanceModel.js";
import { createAcademicPeriodsTable } from "./src/models/academic_periodsModel.js";
import { createSubjectsTable } from "./src/models/subjectsModel.js";
import { createClassSubjectsTable } from "./src/models/class_subjectsModel.js";
import { createStudentResultsTable } from "./src/models/student_resultsModel.js";
import { createStudentReportCommentsTable } from "./src/models/student_report_commentsModel.js";
import { createStudentResultSubmissionsTable } from "./src/models/student_result_submissionsModel.js";
import { createStudentPromotionsTable } from "./src/models/studentPromotionsModel.js";
import { createStudentGraduationsTable } from "./src/models/studentGraduationsModel.js";

import {
    createClassesTable,
    createSchoolClasses
} from "./src/models/classesModel.js";

// Routes
import studentPostRoute from "./src/routes/studentsPostRoute.js";
import studentsGetRoute from "./src/routes/studentsGetRoutes.js";
import adminPostRoute from "./src/routes/adminPostRoute.js";
import adminGetRoute from "./src/routes/adminGetRoute.js";
import teachersPostRoute from "./src/routes/teachersPostRoute.js";
import teachersGetRoute from "./src/routes/teachersGetRoute.js";
import attendancePostRoutes from "./src/routes/attendancePostRoutes.js";
import attendanceGetRoutes from "./src/routes/attendanceGetRoute.js";
import attendanceAuditGetRoute from "./src/routes/attendanceAuditGetRoutes.js";
import classesRoutes from "./src/routes/classesRoutes.js";
import subjectsRoute from "./src/routes/subjectsRoute.js";
import publicRoute from "./src/routes/publicRoutes.js";

// Middleware
import errorMildleware from "./src/mildleware/errorMildleware.js";

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;

// Frontend origins allowed to communicate with this backend.
const allowedOrigins = [
    "https://st-patrick-model-primary-school-1.onrender.com",
    "https://st-patrick-model-primary-school-1.onrender.com",

    ...(process.env.FRONTEND_URL
        ? process.env.FRONTEND_URL.split(",").map(
            (url) => url.trim()
        ).filter(Boolean)
        : [])
];

console.log("Current environment:", process.env.NODE_ENV);

console.log("Allowed frontend origins:", allowedOrigins);

// CORS configuration
app.use(cors({
    origin: (origin, callback) => {
        // Allow requests without an Origin header, such as health checks
        // and server-to-server requests.
        if (!origin || allowedOrigins.includes(origin)) {
            return callback(null, true);
        }

        return callback(
            new Error(`CORS blocked this origin: ${origin}`)
        );
    },

    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],

    allowedHeaders: [
        "Content-Type",
        "Authorization"
    ],

    credentials: true
}));

// General middleware
app.use(express.json());
app.use(cookieParser());

// Health-check endpoint
app.get("/api/v1/health", (req, res) => {
    res.status(200).json({
        status: true,
        message: "St. Patrick School API is running"
    });
});

// API routes
app.use("/api/v1", adminPostRoute);
app.use("/api/v1", adminGetRoute);

app.use("/api/v1", teachersPostRoute);
app.use("/api/v1", teachersGetRoute);

app.use("/api/v1", attendancePostRoutes);
app.use("/api/v1", attendanceGetRoutes);
app.use("/api/v1", attendanceAuditGetRoute);

app.use("/api/v1", studentPostRoute);
app.use("/api/v1", studentsGetRoute);

app.use("/api/v1", classesRoutes);
app.use("/api/v1", subjectsRoute);
app.use("/api/v1", publicRoute);

// Database initialization
const initializeDatabase = async () => {

    // 1. Classes must exist before students and class assignments.
    await createClassesTable();
    await createSchoolClasses();

    // 2. Core accounts.
    await createAdmin_model();
    await createTeachersTable();

    // 3. Academic structure.
    await createAcademicPeriodsTable();
    await createSubjectsTable();

    // 4. Students depend on the classes table.
    await createStudentsModels();

    // 5. Attendance depends on students.
    await createAttendanceTable();
    await createAttendanceAuditTable();

    // 6. Teacher assignments depend on classes, subjects and teachers.
    await createClassSubjectsTable();

    // 7. Results depend on students, teachers, academic periods and class subjects.
    await createStudentResultsTable();
    await createStudentResultSubmissionsTable();

    // 8. Other student-related tables.
    await createStudentReportCommentsTable();
    await createStudentPromotionsTable();
    await createStudentGraduationsTable();

    console.log("Database tables initialized successfully.");
};

// 404 handler
app.use((req, res, next) => {
    const error = new Error("page not found");
    error.statusCode = 404;
    next(error);
});

// Global error middleware
app.use(errorMildleware);

// Start the server only after database initialization.
const startServer = async () => {
    try {
        await initializeDatabase();

        app.listen(PORT, () => {
            console.log(`St. Patrick School API running on port ${PORT}`);
        });

    } catch (error) {
        console.error("Failed to start the application:", error);
        process.exit(1);
    }
};

startServer();
