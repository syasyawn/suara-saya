import { useEffect, useState } from "react";
import{ useAuth } from "../context/AuthContext";

export default function TecaherDashboard(){
    const { logout, authFetch } = useAuth();
    const [mesage, setMessage] = useState("Loading..");

    useEffect(() => {
        (async () => {
            try {
                const res = await authFetch("/api/teacher/dashboard-data");
                if (res.ok) {
                    const data = await res.json();
                    setMessage(data.message);
                }
            } catch {
                setMessage("Cannot reach the server.");
            }
        })();
    }, [authFetch]);

    return (
        <div style={{padding: 24}}>
            <h1>Teacher Dashboard</h1>
            <p>{message}</p>
            <button onClick={logout}>Logout</button>
        </div>
    );
}