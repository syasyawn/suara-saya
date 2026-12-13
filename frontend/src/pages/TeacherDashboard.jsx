
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import TeacherDashboard from "../components/teacher/TeacherDashboard";
import { useIcons } from "../context/IconContext";

export default function TeacherDashboardPage() {
  const { logout, authFetch } = useAuth();

  const [message, setMessage] = useState("Loading...");
  const { icons, setIcons } = useIcons();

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
    <div>
      {!import.meta.env.DEV && (
        <div role="status">{message}</div>
    )}

      <TeacherDashboard
        icons={icons}
        setIcons={setIcons}
        logout={logout}
      />
    </div>
  );
}
