import { configureStore } from "@reduxjs/toolkit";

import { setupApiInterceptors } from "../services/api";

import authReducer, { logout } from "../../src/features/auth/authSlice";
import adminDashboardReducer from "../features/adminDashboard/adminDashboardSlice";
import adminManagementReducer from "../features/adminManagement/adminManagementSlice";
import attendanceReducer from "../features/attendance/attendanceSlice";
import teacherManagementReducer from "../features/teacherManagement/teacherManagementSlice";
import studentManagementReducer from "../features/studentManagement/studentManagementSlice";
import resultManagementReducer from "../features/studentManagement/resultManagementSlice";
import schoolResourcesReducer from "../features/teacherManagement/schoolResourcesSlice";
import studentPortalReducer, {
    studentSessionExpired
} from "../features/students/studentPortalSlice";
import teacherPortalReducer, {
    teacherSessionExpired
} from "../features/teachers/teacherPortalSlice";

const store = configureStore({
    reducer: {
        auth: authReducer,
        adminDashboard: adminDashboardReducer,

        // Admin Management
        adminManagement: adminManagementReducer,

        attendance: attendanceReducer,
        teacherManagement: teacherManagementReducer,
        studentManagement: studentManagementReducer,
        resultManagement: resultManagementReducer,
        schoolResources: schoolResourcesReducer,

        // Student portal
        studentPortal: studentPortalReducer,

        // Teacher portal (login, profile, academic periods)
        teacherPortal: teacherPortalReducer
    }
});

// Connect the API's 401 handling to the store without importing the store
// inside api.js (that would be a circular import).
setupApiInterceptors({
    onAdminUnauthorized: () => store.dispatch(logout()),
    onStudentUnauthorized: () => store.dispatch(studentSessionExpired()),
    onTeacherUnauthorized: () => store.dispatch(teacherSessionExpired())
});

export default store;