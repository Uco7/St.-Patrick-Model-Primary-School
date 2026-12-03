import axios from "axios";

/*
 * This file must NOT import the Redux store or any slice: slices import
 * services, services import this file, and the store imports the slices,
 * so importing the store here creates a circular import.
 * store.js calls setupApiInterceptors() after the store is created.
 */

const api = axios.create({
    baseURL: "http://localhost:5000/api/v1",
    withCredentials: true,

    headers: {
        "Content-Type": "application/json"
    }
});

let interceptorId = null;

export const setupApiInterceptors = ({
    onAdminUnauthorized,
    onStudentUnauthorized,
    onTeacherUnauthorized
}) => {
    // Avoid stacking interceptors if this runs twice (hot reload).
    if (interceptorId !== null) {
        api.interceptors.response.eject(interceptorId);
    }

    interceptorId = api.interceptors.response.use(
        (response) => response,

        (error) => {
            const config = error.config || {};
            const url = config.url || "";

            if (error.response?.status === 401 && !url.includes("/login")) {
                // Each portal only clears its own session. Teacher requests
                // set `portal: "teacher"`, because admin routes also start
                // with /teacher.
                if (config.portal === "teacher") {
                    onTeacherUnauthorized?.();
                } else if (url.startsWith("/student")) {
                    onStudentUnauthorized?.();
                } else {
                    onAdminUnauthorized?.();
                }
            }

            if (!error.response) {
                console.error("Network error: Unable to reach the server.");
            }

            return Promise.reject(error);
        }
    );
};

export default api;