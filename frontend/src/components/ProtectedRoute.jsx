import {Navigate, useLocation} from "react-router-dom";
import {useAuth} from "../context/AuthContext";

export default function ProtectedRoute({children}) {
    const {isAuthented, checking} = useAuth();
    const location = useLocation();

    if (checking) return <p>Loading...</p>;

    if(!isAuthenticated) {
        return <Navigate to= "/teacher/login" state={{from: location}} replace />;
    }
    return children;
}