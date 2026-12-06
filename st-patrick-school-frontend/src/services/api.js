
import axios from "axios";

/*
 * This file must NOT import the Redux store or any slice.
 * store.js calls setupApiInterceptors() after the store is created.
 */

const API_BASE_URL =
    import.meta.env.VITE_API_URL ||
    "https://st-patrick-model-primary-school.onrender.com/api/v1";

const api = axios.create({
    baseURL: API_BASE_URL,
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
    // Avoid stacking interceptors if this runs twice.
    if (interceptorId !== null) {
        api.interceptors.response.eject(interceptorId);
    }

    interceptorId = api.interceptors.response.use(
        (response) => response,

        (error) => {
            const config = error.config || {};
            const url = config.url || "";

            if (
                error.response?.status === 401 &&
                !url.includes("/login")
            ) {
                if (config.portal === "teacher") {
                    onTeacherUnauthorized?.();
                } else if (url.startsWith("/student")) {
                    onStudentUnauthorized?.();
                } else {
                    onAdminUnauthorized?.();
                }
            }

            if (!error.response) {
                console.error(
                    "Network error: Unable to reach the server."
                );
            }

            return Promise.reject(error);
        }
    );
};

export default api;
