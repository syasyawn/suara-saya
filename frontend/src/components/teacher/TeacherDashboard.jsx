
import { useState } from "react";
import "./TeacherDashboard.css";
import StudentManagement from "./StudentManagement";
import CustomiseBoard from "./CustomiseBoard";

function TeacherDashboard({ icons, setIcons, logout }) {
  const [activePage, setActivePage] = useState("Home");

  const [students, setStudents] = useState([
    { id: 1, name: "Ahmad", age: 8 },
    { id: 2, name: "Aisyah", age: 7 },
    { id: 3, name: "Daniel", age: 9 },
  ]);

  const menuItems = [
    { name: "Home", icon: "🏠" },
    { name: "Students", icon: "👥" },
    { name: "Customise Board", icon: "🖼️" },
    { name: "Settings", icon: "⚙️" },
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
      name: "Settings",
      icon: "⚙️",
      description: "Adjust accessibility preferences",
      color: "purple",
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
          <div className="teacher-profile">👤 Teacher</div>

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
            />
          ) : activePage === "Customise Board" ? (
            <CustomiseBoard 
              icons={icons}
              setIcons={setIcons}
            />
          ) : (
            <>
              <h1>{activePage}</h1>
              <p>This page is under development.</p>
            </>
          )}
        </main>
      </div>
    </div>
  );
}

export default TeacherDashboard;
