import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { postJson } from "../context/api";
import TeacherAuthLayout from "./TeacherAuthLayout";
import TeacherField from "./TeacherField";

export default function TeacherSignup() {
  const [name, setName] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [email, setEmail] = useState("");
  const [school, setSchool] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const digitsOnly = (setter) => (e) => setter(e.target.value.replace(/\D/g, ""));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (name.trim().length < 3) {
      setError("Username must be at least 3 characters.");
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError("PIN must be 4 to 6 digits.");
      return;
    }
    if (pin !== confirmPin) {
      setError("The two PINs do not match.");
      return;
    }
    if (!email.trim() || !school.trim()) {
      setError("Enter your email and school or centre.");
      return;
    }

    setLoading(true);
    try {
      await postJson("/api/auth/register", {
        teacherName: name.trim(),
        teacherPin: pin,
        email: email.trim(),
        school: school.trim(),
      });
      navigate("/teacher/login", {
        state: { notice: "Account created. Please log in." },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TeacherAuthLayout title="Teacher sign-up">
      <form onSubmit={handleSubmit}>
        <TeacherField
          icon="user"
          type="text"
          placeholder="Username"
          maxLength={30}
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          disabled={loading}
          autoFocus
        />
        <TeacherField
          icon="email"
          type="email"
          placeholder="Email address"
          value={email}
          onChange={e => setEmail(e.target.value)}
          autoComplete="email"
          maxLength={254}
          disabled={loading}
          required
        />
        <TeacherField
          icon="school"
          type="text"
          placeholder="School / Centre"
          value={school}
          onChange={e => setSchool(e.target.value)}
          autoComplete="organization"
          maxLength={140}
          disabled={loading}
          required
        />
        <TeacherField
          icon="lock"
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="PIN (4 to 6 digits)"
          value={pin}
          onChange={digitsOnly(setPin)}
          autoComplete="new-password"
          disabled={loading}
        />
        <TeacherField
          icon="lock"
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="Confirm PIN"
          value={confirmPin}
          onChange={digitsOnly(setConfirmPin)}
          autoComplete="new-password"
          disabled={loading}
        />
        {error && <p className="tauth-error" role="alert">{error}</p>}

        <button className="tauth-button" type="submit" disabled={loading}>
          {loading ? "Creating..." : "Create account"}
        </button>
      </form>

      <p className="tauth-foot">
        Already have an account? <Link to="/teacher/login">Login</Link>
      </p>
    </TeacherAuthLayout>
  );
}