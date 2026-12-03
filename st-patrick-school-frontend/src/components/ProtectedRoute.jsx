import { useSelector } from "react-redux";
import { Navigate,Outlet } from "react-router-dom";
import { GraduationCap } from "lucide-react";
const ProtectedRoute=()=>{
     
    
    const { isAuthenticated, isLoading } = useSelector(
    (state) => state.auth
);


if (isLoading) {
    return (
        <div className="auth-loading-screen">
            <div className="auth-loader">
                <div className="auth-loader-ring"></div>

                <div className="auth-loader-icon">
                    <GraduationCap size={35} />
                </div>
            </div>

            <h2>St. Patrick Model Primary School</h2>

            <p>Preparing your dashboard</p>

            <div className="auth-loading-dots">
                <span></span>
                <span></span>
                <span></span>
            </div>
        </div>
    );
}

    if(!isAuthenticated){
       return <Navigate to="/login" replace />;

    }
    return  <Outlet/>
}
export default ProtectedRoute