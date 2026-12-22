
import {useNavigate} from 'react-router-dom'
import {useStoredState} from '../../services/useStoredState'
import {useAuth} from '../../context/AuthContext'
import ActivityHistory from './ActivityHistory'
import { useState } from "react";
import "./TeacherDashboard.css";
import StudentManagement from "./StudentManagement";
import CustomiseBoard from "./CustomiseBoard";

function TeacherDashboard({ icons, setIcons, logout }) {
  const [activePage, setActivePage] = useState("Home");

  const {account,startPractice} = useAuth()
  const navigate = useNavigate()
  const [students,setStudents,ready,error] = useStoredState('roster:' + account.teacher.owner, [
    { id: 1, name: "Ahmad", age: 8 },
    { id: 2, name: "Aisyah", age: 7 },
    { id: 3, name: "Daniel", age: 9 },
    { id: 4, name: "Sara", age: 7 },
  ]);

  function board(student) {
    if (student) startPractice(student)
    // Opening the class board signs out through App on mount.
    navigate('/',{replace:true})
  }
  if (!ready) return <p>Opening dashboard…</p>
  const menuItems = [
    { name: "Home", icon: "🏠" },
    { name: "Students", icon: "👥" },
    { name: "Customise Board", icon: "🖼️" },
    { name: "Reports", icon: "📊" },
  ];

  const dashboardCards = [
    {
      name: "Students",
      icon: "👥",
      description: "Manage student profiles",
      count: `${students.length} students`,
      color: "green",
    },
    {
      name: "Customise Board",
      icon: "🖼️",
      description: "Edit categories, phrases and icons",
      count: `${icons.length} picture icons`,
      color: "blue",
    },
    {
      name: "Reports",
      icon: "📊",
      description: "View communication records",
      color: "pink",
    },
  ];

  return (
    <div className="teacher-dashboard">
      <header className="teacher-header">
        <h2>🎓 Teacher Dashboard</h2>

        <div className="teacher-header-actions">
          <div className="teacher-profile">👤 {account.teacher.teacherName}</div>

          <button className="student-add-btn" onClick={() => board()}>Class board</button>
          <button
            className="teacher-logout-btn"
            onClick={logout}
          >
            Logout
          </button>
        </div>
      </header>

      <div className="teacher-layout">
        <aside className="teacher-sidebar">
          {menuItems.map((item) => (
            <button
              key={item.name}
              className={`teacher-menu-item ${
                activePage === item.name ? "active" : ""
              }`}
              onClick={() => setActivePage(item.name)}
            >
              <span>{item.icon}</span>
              {item.name}
            </button>
          ))}
        </aside>

        <main className="teacher-content">
          {error && <p role="alert">Changes cannot be saved on this device.</p>}
          {activePage === "Home" ? (
            <>
              <h1>Welcome, Teacher!</h1>
              <p>
                Manage the communication board, settings
                and student progress.
              </p>

              <div className="teacher-card-grid">
                {dashboardCards.map((card) => (
                  <button
                    key={card.name}
                    className={`teacher-card ${card.color}`}
                    onClick={() => setActivePage(card.name)}
                  >
                    <span className="teacher-card-icon">
                      {card.icon}
                    </span>
                    <h3>{card.name}</h3>

                    {card.count && (
                      <div className="teacher-card-count">
                        {card.count}
                      </div>
                    )}

                    <p>{card.description}</p>
                  </button>
                ))}
              </div>
            </>
          ) : activePage === "Students" ? (
            <StudentManagement 
              students={students}
              setStudents={setStudents}
              onStart={board}
            />
          ) : activePage === "Customise Board" ? (
            <CustomiseBoard 
              icons={icons}
              setIcons={setIcons}
            />
          ) : (
            <ActivityHistory students={students} />
          )}
        </main>
      </div>
    </div>
  );
}

export default TeacherDashboard;
