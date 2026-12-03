import "./App.css";

import {
  BrowserRouter,
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import ProtectedRoute from "./components/ProtectedRoute";
import AuthInitializer from "./components/AuthInitializer";

// Admin pages
import AdminDashBord from "./pages/admin/AdminDashboard";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminRegistration from "./pages/admin/AdminRegistration";
import Attendance from "./pages/admin/Attendance";
import Results from "./pages/admin/Results";

// Student and teacher registration
import StudentRegistration from "./pages/students/StudentRegistration";
import TeacherRegistration from "./pages/admin/teachers/TeacherRegistration";

// Student pages
import StudentLayout from "./pages/students/StudentLayout";
import StudentDashboard from "./pages/students/StudentDashboard";
import StudentAttendance from "./pages/students/StudentAttendance";
import StudentResults from "./pages/students/StudentResults";
import StudentLogin from "./pages/students/StudentLogin";
import AdminManagement from "./pages/admin/AdminManagement";
import ViewAdmin from "./pages/admin/ViewAdmin";
import EditAdmin from "./pages/admin/EditAdmin";
import TeacherManagement from "./pages/admin/teachers/TeacherManagement";
import ViewTeacher from "./pages/admin/teachers/ViewTeacher";
import EditTeacher from "./pages/admin/teachers/EditTeacher";
import ChangeTeacherPassword from "./pages/admin/teachers/ChangeTeacherPassword";
import TeacherStatistics from "./pages/admin/teachers/TeacherStatistics";
import StudentManagement from "./pages/admin/students/StudentManagement";
import ViewStudent from "./pages/admin/students/ViewStudent";
import EditStudent from "./pages/admin/students/EditStudent";
import StudentStatistics from "./pages/admin/students/StudentStatistics";

import StudentReportCard from "./pages/admin/students/StudentReportCard";
import StudentEndOfSession from "./pages/admin/students/StudentEndOfSession";
import StudentGraduationHistory from "./pages/admin/students/StudentGraduationHistory";

// Teacher pages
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

import ChangeAdminPassword from "./pages/admin/ChangeAdminPassword";
import ResultReview from "./pages/admin/ResultReview";
import PublishedResults from "./pages/admin/PublishedResults";
import TeacherProtectedRoute from "./components/TeacherProtectedRoute";
import LandingPage from "./pages/LandingPage";


function App() {
  return (
    <BrowserRouter>
      <AuthInitializer>
        <Routes>

          {/* Default route */}
          <Route
            path="/"
            element={<Navigate to="/login" replace />}
          />

          {/* Admin login */}
          <Route
            path="/login"
            element={<AdminLogin />}
          />

          {/* Protected admin pages */}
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

            {/* Change a teacher's password (admin action) */}
            <Route
              path="/admin/teachers/:id/change-password"
              element={<ChangeTeacherPassword />}
            />
          </Route>
          {/* admin protected route end----------- */}


          {/* Student login */}
          <Route
            path="/student/login"
            element={<StudentLogin />}
          />

          {/* Student portal: StudentLayout handles the login check,
              sidebar and topbar, and renders each page in its <Outlet /> */}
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


          {/* Admin result pages */}
          <Route
            path="/admin/result-review"
            element={<ResultReview />}
          />

          <Route
            path="/admin/view-published/result"
            element={<PublishedResults />}
          />


          {/* Teacher Management */}
          <Route
            path="/admin/teachers"
            element={<TeacherManagement />}
          />

          {/* Teacher Statistics */}
          <Route
            path="/admin/teachers/statistics"
            element={<TeacherStatistics />}
          />

          {/* Edit Teacher */}
          <Route
            path="/admin/teachers/:id/edit"
            element={<EditTeacher />}
          />

          {/* View Teacher */}
          <Route
            path="/admin/teachers/:id"
            element={<ViewTeacher />}
          />

          {/* Student Management */}
          <Route
            path="/admin/students"
            element={<StudentManagement />}
          />

          {/* Student Statistics */}
          <Route
            path="/admin/students/statistics"
            element={<StudentStatistics />}
          />

          {/* Edit Student */}
          <Route
            path="/admin/students/:id/edit"
            element={<EditStudent />}
          />

          {/* View Student */}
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


          {/* Teacher login */}
          <Route
            path="/teacher/login"
            element={<TeacherLogin />}
          />

          {/* Teacher portal: TeacherProtectedRoute checks the teacher login */}
          <Route element={<TeacherProtectedRoute />}>
            <Route
              path="/teacher/dashboard"
              element={<TeacherDashboard />}
            />

            <Route
              path="/teacher/my-class"
              element={<MyClass />}
            />

            {/* View one student (MyClass links to /teacher/students/:id) */}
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
            <Route
              path="/st-patrick/model/primary-school"
              element={< LandingPage />}
            />


        </Routes>
      </AuthInitializer>
    </BrowserRouter>
  );
}

export default App;