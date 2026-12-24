import { useState, useEffect } from "react";
import { Link, useNavigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import TeacherAuthLayout from "./TeacherAuthLayout";
import TeacherField from "./TeacherField";

export default function TeacherLogin() {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [lockSeconds, setLockSeconds] = useState(0);
  const [loading, setLoading] = useState(false);

  const { login, practice, boardTeacher } = useAuth();
  const [switchTeacher, setSwitchTeacher] = useState(false);
  const returningTeacher = practice?.teacherName || (!switchTeacher && boardTeacher);
  const identifier = returningTeacher || name.trim();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from?.pathname || "/teacher/dashboard";
  const notice = location.state?.notice || "";

  // Countdown while locked
  useEffect(() => {
    if (lockSeconds <= 0) return;
    const t = setTimeout(() => setLockSeconds((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [lockSeconds]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!identifier) {
      setError("Enter your username or email.");
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError("PIN must be 4 to 6 digits.");
      return;
    }

    setLoading(true);
    try {
      await login(identifier, pin);
      navigate(redirectTo, { replace: true });
    } catch (err) {
      if (err.status === 423) {
        setLockSeconds(err.data?.remainingSeconds || 60);
      } else {
        setError(err.message);
      }
      setPin("");
    } finally {
      setLoading(false);
    }
  };

  const locked = lockSeconds > 0;

  return (
    <TeacherAuthLayout title={returningTeacher ? "Teacher PIN" : "Teacher login"}>
      {returningTeacher && (
        <p className="tauth-info">
          {practice ? `Enter your PIN to end ${practice.student.name}’s practice and return to the dashboard.`
                    : "Enter your PIN to return to the teacher dashboard."}
        </p>
      )}
      <form onSubmit={handleSubmit}>
        {!returningTeacher && <TeacherField
          icon="user"
          type="text"
          placeholder="Username or email"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          disabled={loading || locked}
          autoFocus
        />}
        <TeacherField
          icon="lock"
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="PIN"
          value={pin}
          onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
          autoComplete={returningTeacher ? "off" : "current-password"}
          autoFocus={Boolean(returningTeacher)}
          disabled={loading || locked}
        />

        <Link className="tauth-link" to="/teacher/forgot-pin">
          Forgot PIN?
        </Link>

        {notice && <p className="tauth-notice" role="status">{notice}</p>}
        {locked && (
          <p className="tauth-error" role="alert">
            Too many wrong attempts. Try again in {lockSeconds}s.
          </p>
        )}
        {error && !locked && (
          <p className="tauth-error" role="alert">{error}</p>
        )}

        <button
          className="tauth-button"
          type="submit"
          disabled={loading || locked || !identifier || pin.length < 4}
        >
          {loading ? "Checking..." : practice ? "End practice" : returningTeacher ? "Unlock dashboard" : "Login"}
        </button>
      </form>

      <p className="tauth-foot">
        {returningTeacher || practice ? <Link to="/">Return to board</Link>
          : <>New teacher? <Link to="/teacher/signup">Sign up</Link></>}
      </p>
      {boardTeacher && !practice && !switchTeacher && (
        <button type="button" className="tauth-switch" disabled={loading}
          onClick={() => { setPin(""); setError(""); setSwitchTeacher(true); }}>
          Sign in as another teacher
        </button>
      )}
    </TeacherAuthLayout>
  );
}