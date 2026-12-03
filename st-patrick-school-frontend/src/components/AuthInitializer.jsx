
import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { getAdminProfile } from "../services/admin/adminService";
import {
    authCheckSuccess,
    authCheckFailed
} from "../features/auth/authSlice";

function AuthInitializer({ children }) {

    const dispatch = useDispatch();
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        const checkAuthentication = async () => {
            try {
                await new Promise((resolve) => setTimeout(resolve, 2000));

                const response = await getAdminProfile();

                setErrorMessage("");
                dispatch(authCheckSuccess(response.admin));

            } catch (error) {

                if (!error.response) {
                    setErrorMessage(
                        "Unable to connect to the school server. Please check your connection."
                    );

                } else if (error.response.status === 401) {
                    setErrorMessage("");
                    dispatch(authCheckFailed());

                } else if (error.response.status === 403) {
                    setErrorMessage(
                        "You do not have permission to access this dashboard."
                    );

                } else {
                    setErrorMessage(
                        "Something went wrong on the server. Please try again later."
                    );
                }
            }
        };

        checkAuthentication();
    }, [dispatch]);

    if (errorMessage) {
        return (
            <div className="auth-network-error">
                <div className="network-error-icon">
                    <span>!</span>
                </div>

                <h2>Unable to Continue</h2>

                <p>{errorMessage}</p>

                <button onClick={() => window.location.reload()}>
                    Try Again
                </button>
            </div>
        );
    }

    return children;
}

export default AuthInitializer;
