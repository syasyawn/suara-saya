import { useState, useEffect } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function TeacherLogin() {
    const [pin, setPin] = useState("");
    const [error, setError] = useState("");
    const [lockSeconds, setLockSeconds] = useState(0);
    const [loading, setLoading] = useState(false);

    const {login} = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const redirectTo = location.state?.from?.pathname || "/teacher/dashboard";

    //countdown while locked 
    useEffect(() => {
        if (lockSeconds <= 0) return;
        const t = setTimeout(() => setLockSeconds((s) => s-1), 1000);
        return () => clearTimeout(t);
    }, [lockSeconds]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if(!/^\d{4,6}$/.test(pin)) {
            setError("PIN must be 4 to 6 digits.");
            return;
        }

        setLoading(true);
        try{
            await login(pin);
            navigate(redirectTo, { replace: true });
        } catch (err) {
            if (err.status === 423) {
                setError(err.message); // like "Invalid PIN, 2 attempt(s) remaining."
            }
            setPin("");
        }finally {
            setLoading(false);
        }
    };

    const locked = lockSeconds > 0;

    return (
        <div style = {{ maxWidth: 320, margin: "80px auto", textAlign: "center"}}>
            <h2>Teacher Login</h2>
            <form onSubmit ={handleSubmit}>
                <input
                    type="password"
                    inputMode="numneric"
                    maxLength={6}
                    value={pin}
                    onChange={(e) => setPin(e.target.value.replace(/\D/g,""))}
                    placeholder="Enter PIN"
                    autoFocus
                    disabled={loading || locked}
                />
                <button type="submit" disabled={loading || locked || pin.length < 4}>
                    {loading ? "Checking..." : "Login"}
                </button>
            </form>

            {locked && (
                <p role="alert" style={{ color: "crimson"}}>
                    Too many wrong attempts. Try again in {lockSecond}s.
                </p>
            )}
            {error && !locked && (
                <p role="alert" style={{ color: "crimson" }}>{error}</p>

            )}
        </div>
    );
}