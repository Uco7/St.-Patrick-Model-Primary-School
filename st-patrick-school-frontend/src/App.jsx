
import "./App.css";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AuthInitializer from "./components/AuthInitializer";
import TeacherProtectedRoute from "./components/TeacherProtectedRoute";

// Admin pages
import AdminDashBord from "./pages/admin/AdminDashboard";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRegistration from "./pages/admin/AdminRegistration";
import Attendance from "./pages/admin/Attendance";
import Results from "./pages/admin/Results";
import AdminManagement from "./pages/admin/AdminManagement";
import ViewAdmin from "./pages/admin/ViewAdmin";
import EditAdmin from "./pages/admin/EditAdmin";
import ChangeAdminPassword from "./pages/admin/ChangeAdminPassword";

// Student registration
import StudentRegistration from "./pages/students/StudentRegistration";

// Teacher registration and management
import TeacherRegistration from "./pages/admin/teachers/TeacherRegistration";
import TeacherManagement from "./pages/admin/teachers/TeacherManagement";
import ViewTeacher from "./pages/admin/teachers/ViewTeacher";
import EditTeacher from "./pages/admin/teachers/EditTeacher";
import ChangeTeacherPassword from "./pages/admin/teachers/ChangeTeacherPassword";
import TeacherStatistics from "./pages/admin/teachers/TeacherStatistics";

// Student management
import StudentManagement from "./pages/admin/students/StudentManagement";
import ViewStudent from "./pages/admin/students/ViewStudent";
import EditStudent from "./pages/admin/students/EditStudent";
import StudentStatistics from "./pages/admin/students/StudentStatistics";
import StudentReportCard from "./pages/admin/students/StudentReportCard";
import StudentEndOfSession from "./pages/admin/students/StudentEndOfSession";
import StudentGraduationHistory from "./pages/admin/students/StudentGraduationHistory";

// Student portal
import StudentLayout from "./pages/students/StudentLayout";
import StudentDashboard from "./pages/students/StudentDashboard";
import StudentAttendance from "./pages/students/StudentAttendance";
import StudentResults from "./pages/students/StudentResults";
import StudentLogin from "./pages/students/StudentLogin";

// Teacher portal
import TeacherLogin from "./pages/teachers/TeacherLogin";
import TeacherDashboard from "./pages/teachers/TeacherDashboard";
import TeacherAttendance from "./pages/teachers/TeacherAttendance";
import MyClass from "./pages/teachers/MyClass";
import UploadResults from "./pages/teachers/UploadResults";
import ResultSubmissions from "./pages/teachers/ResultSubmissions";
import RejectedResults from "./pages/teachers/RejectedResults";
import ViewResultSubmission from "./pages/teachers/ViewResultSubmission";
import CorrectRejectedResults from "./pages/teachers/CorrectRejectedResults";
import ApprovedResults from "./pages/teachers/ApprovedResults";
import TeacherViewStudent from "./pages/teachers/TeacherViewStudent";

// Admin results
import ResultReview from "./pages/admin/ResultReview";
import PublishedResults from "./pages/admin/PublishedResults";

// Public Landing Page
import LandingPage from "./pages/LandingPage";


function App() {
  return (
    <BrowserRouter>
      <AuthInitializer>
        <Routes>

          {/* ========================================
              PUBLIC ROUTES
          ======================================== */}

          {/* Default homepage */}
          <Route
            path="/"
            element={
              <Navigate
                to="/st-patrick/model/primary-school"
                replace
              />
            }
          />

          {/* School Landing Page */}
          <Route
            path="/st-patrick/model/primary-school"
            element={<LandingPage />}
          />

          {/* Admin login */}
          <Route
            path="/login"
            element={<AdminLogin />}
          />

          {/* Student login */}
          <Route
            path="/student/login"
            element={<StudentLogin />}
          />

          {/* Teacher login */}
          <Route
            path="/teacher/login"
            element={<TeacherLogin />}
          />


          {/* ========================================
              PROTECTED ADMIN ROUTES
          ======================================== */}

          <Route element={<ProtectedRoute />}>

            <Route
              path="/admin/dashboard"
              element={<AdminDashBord />}
            />

            <Route
              path="/admin/management"
              element={<AdminManagement />}
            />

            <Route
              path="/admin/management/:id"
              element={<ViewAdmin />}
            />

            <Route
              path="/admin/management/:id/edit"
              element={<EditAdmin />}
            />

            <Route
              path="/admin/register"
              element={<AdminRegistration />}
            />

            <Route
              path="/admin/students/register"
              element={<StudentRegistration />}
            />

            <Route
              path="/admin/teachers/register"
              element={<TeacherRegistration />}
            />

            <Route
              path="/admin/attendance"
              element={<Attendance />}
            />

            <Route
              path="/admin/manage/students/results"
              element={<Results />}
            />

            <Route
              path="/admin/management/:id/change-password"
              element={<ChangeAdminPassword />}
            />

            <Route
              path="/admin/teachers/:id/change-password"
              element={<ChangeTeacherPassword />}
            />

            {/* Admin result pages */}
            <Route
              path="/admin/result-review"
              element={<ResultReview />}
            />

            <Route
              path="/admin/view-published/result"
              element={<PublishedResults />}
            />

            {/* Teacher management */}
            <Route
              path="/admin/teachers"
              element={<TeacherManagement />}
            />

            <Route
              path="/admin/teachers/statistics"
              element={<TeacherStatistics />}
            />

            <Route
              path="/admin/teachers/:id/edit"
              element={<EditTeacher />}
            />

            <Route
              path="/admin/teachers/:id"
              element={<ViewTeacher />}
            />

            {/* Student management */}
            <Route
              path="/admin/students"
              element={<StudentManagement />}
            />

            <Route
              path="/admin/students/statistics"
              element={<StudentStatistics />}
            />

            <Route
              path="/admin/students/:id/edit"
              element={<EditStudent />}
            />

            <Route
              path="/admin/students/:id"
              element={<ViewStudent />}
            />

            <Route
              path="/admin/students/:id/report-card"
              element={<StudentReportCard />}
            />

            <Route
              path="/admin/students/:id/end-of-session"
              element={<StudentEndOfSession />}
            />

            <Route
              path="/admin/students/:id/graduation-history"
              element={<StudentGraduationHistory />}
            />

          </Route>


          {/* ========================================
              STUDENT PORTAL
          ======================================== */}

          <Route
            path="/student"
            element={<StudentLayout />}
          >

            <Route
              index
              element={<Navigate to="dashboard" replace />}
            />

            <Route
              path="dashboard"
              element={<StudentDashboard />}
            />

            <Route
              path="attendance"
              element={<StudentAttendance />}
            />

            <Route
              path="results"
              element={<StudentResults />}
            />

          </Route>


          {/* ========================================
              PROTECTED TEACHER ROUTES
          ======================================== */}

          <Route element={<TeacherProtectedRoute />}>

            <Route
              path="/teacher/dashboard"
              element={<TeacherDashboard />}
            />

            <Route
              path="/teacher/my-class"
              element={<MyClass />}
            />

            <Route
              path="/teacher/students/:studentId"
              element={<TeacherViewStudent />}
            />

            <Route
              path="/teacher/my-class/:studentId"
              element={<TeacherViewStudent />}
            />

            <Route
              path="/teacher/attendance"
              element={<TeacherAttendance />}
            />

            <Route
              path="/teacher/upload-results"
              element={<UploadResults />}
            />

            <Route
              path="/teacher/result-submissions"
              element={<ResultSubmissions />}
            />

            <Route
              path="/teacher/result-submissions/:id"
              element={<ViewResultSubmission />}
            />

            <Route
              path="/teacher/approved-results"
              element={<ApprovedResults />}
            />

            <Route
              path="/teacher/rejected-results"
              element={<RejectedResults />}
            />

            <Route
              path="/teacher/rejected-results/:id/correct"
              element={<CorrectRejectedResults />}
            />

          </Route>


          {/* ========================================
              FALLBACK ROUTE
          ======================================== */}

          <Route
            path="*"
            element={
              <Navigate
                to="/st-patrick/model/primary-school"
                replace
              />
            }
          />

        </Routes>
      </AuthInitializer>
    </BrowserRouter>
  );
}

export default App;
