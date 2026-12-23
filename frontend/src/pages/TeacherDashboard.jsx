import { useAuth } from "../context/AuthContext";
import TeacherDashboard from "../components/teacher/TeacherDashboard";
import { useIcons } from "../context/IconContext";

export default function TeacherDashboardPage() {
  const { account, logout } = useAuth();
  const { icons, setIcons } = useIcons();
  return <TeacherDashboard key={account.teacher.owner} icons={icons} setIcons={setIcons} logout={logout} />;
}
