import { Link } from "react-router-dom";
import "./teacher.css";

export default function TeacherAuthLayout({ title, children }) {
  return (
    <div className="tauth-page">
      <Link to="/" className="tauth-back" aria-label="Back to student page">
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M19 12H5M12 19l-7-7 7-7" />
        </svg>
      </Link>
      <div className="tauth-card">
        <h1 className="tauth-title">{title}</h1>
        {children}
      </div>
    </div>
  );
}