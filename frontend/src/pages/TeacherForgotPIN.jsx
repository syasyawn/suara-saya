import {forgetUnlock} from '../context/boardUnlock'
import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { postJson } from "../context/api";
import TeacherAuthLayout from "./TeacherAuthLayout";
import TeacherField from "./TeacherField";

export default function TeacherForgotPin() {
  const phone = import.meta.env.VITE_ADMIN_PHONE?.trim() || "";
  const dial = phone.replace(/[ ()-]/g, "");
  const [name, setName] = useState("");
  const [resetCode, setResetCode] = useState("");
  const [pin, setPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const digitsOnly = (setter) => (e) => setter(e.target.value.replace(/\D/g, ""));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!name.trim()) {
      setError("Enter your email or username.");
      return;
    }
    if (!resetCode.trim()) {
      setError("Enter your recovery code.");
      return;
    }
    if (!/^\d{4,6}$/.test(pin)) {
      setError("New PIN must be 4 to 6 digits.");
      return;
    }
    if (pin !== confirmPin) {
      setError("The two PINs do not match.");
      return;
    }

    setLoading(true);
    try {
      await postJson("/api/auth/reset-pin", {
        teacherName: name.trim(),
        newPin: pin,
        resetCode: resetCode.trim(),
      });
      forgetUnlock()
      navigate("/teacher/login", {
        state: { notice: "PIN reset. Log in and save a new recovery code." },
      });
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <TeacherAuthLayout title="Reset PIN">
      <p className="tauth-info">Use your saved code. Five wrong tries disable it.</p>
      <form onSubmit={handleSubmit}>
        <TeacherField
          icon="user"
          type="text"
          placeholder="Email or username"
          value={name}
          onChange={(e) => setName(e.target.value)}
          autoComplete="username"
          disabled={loading}
          autoFocus
        />
        <TeacherField
          icon="key"
          type="password"
          placeholder="Recovery code"
          value={resetCode}
          onChange={(e) => setResetCode(e.target.value)}
          autoComplete="off"
          disabled={loading}
        />
        <TeacherField
          icon="lock"
          type="password"
          inputMode="numeric"
          maxLength={6}
          placeholder="New PIN"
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
          placeholder="Confirm new PIN"
          value={confirmPin}
          onChange={digitsOnly(setConfirmPin)}
          autoComplete="new-password"
          disabled={loading}
        />

        {error && <p className="tauth-error" role="alert">{error}</p>}

        <button className="tauth-button" type="submit" disabled={loading}>
          {loading ? "Saving..." : "Reset PIN"}
        </button>
      </form>

      <p className="tauth-foot">
        No code? {/^\+?[0-9]{7,15}$/.test(dial)
          ? <a href={`tel:${dial}`}>Call admin {phone}</a>
          : "Contact your school office."}
      </p>
      <p className="tauth-foot">
        <Link to="/teacher/login">Back to login</Link>
      </p>
    </TeacherAuthLayout>
  );
}