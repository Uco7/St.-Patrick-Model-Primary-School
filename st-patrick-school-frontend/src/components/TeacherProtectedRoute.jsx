import { useEffect } from "react";
import { useDispatch, useSelector } from "react-redux";
import { Navigate, Outlet } from "react-router-dom";

import { fetchTeacherProfileThunk } from "../features/teachers/teacherPortalSlice";

import "../styles/teacherPortal.css";

/*
 * Login guard for every /teacher/* page (except /teacher/login).
 * Child pages render through <Outlet />.
 */
function TeacherProtectedRoute() {
    const dispatch = useDispatch();

    const { teacher, authChecked } = useSelector(
        (state) => state.teacherPortal
    );

    useEffect(() => {
        if (!authChecked) {
            dispatch(fetchTeacherProfileThunk());
        }
    }, [dispatch, authChecked]);

    if (!authChecked) {
        return (
            <div className="teacher-fullscreen" role="status">
                Loading your portal...
            </div>
        );
    }

    if (!teacher) {
        return <Navigate to="/teacher/login" replace />;
    }

    return <Outlet />;
}

export default TeacherProtectedRoute;