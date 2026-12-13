
import { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import TeacherDashboard from "../components/teacher/TeacherDashboard";
import { initialIcons } from "../data/communicationData";

export default function TeacherDashboardPage() {
  const { logout, authFetch } = useAuth();

  const [message, setMessage] = useState("Loading...");
  const [icons, setIcons] = useState(initialIcons);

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
      <div style={{ padding: "10px 24px", textAlign: "right" }}>
        <span style={{ marginRight: "16px" }}>{message}</span>
        <button onClick={logout}>Logout</button>
      </div>

      <TeacherDashboard
        icons={icons}
        setIcons={setIcons}
      />
    </div>
  );
}
