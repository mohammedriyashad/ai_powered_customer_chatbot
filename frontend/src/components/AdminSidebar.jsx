import React from "react";
import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import {
  LayoutDashboard,
  Ticket,
  MessageSquare,
  BookOpen,
  LogOut,
  User,
  ArrowLeftRight
} from "lucide-react";

const AdminSidebar = () => {
  const { user, logout } = useAuth();
  const location = useLocation();

  const menuItems = [
    { name: "Dashboard", path: "/admin", icon: <LayoutDashboard size={18} /> },
    { name: "Support Tickets", path: "/admin/tickets", icon: <Ticket size={18} /> },
    { name: "Live Chat Takeover", path: "/admin/chats", icon: <MessageSquare size={18} /> },
    { name: "FAQ Manager", path: "/admin/faq", icon: <BookOpen size={18} /> },
  ];

  return (
    <aside className="sidebar">
      <div className="sidebar-header">
        <div style={{ padding: "8px", background: "rgba(6, 182, 212, 0.2)", borderRadius: "8px", color: "#06b6d4" }}>
          <LayoutDashboard size={22} />
        </div>
        <span className="logo-text" style={{ background: "linear-gradient(135deg, #06b6d4 0%, #4f46e5 100%)", WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
          Admin Console
        </span>
      </div>

      <div className="history-container" style={{ padding: "20px 16px" }}>
        <div className="history-title">Management</div>
        {menuItems.map((item, idx) => {
          const isActive = location.pathname === item.path;
          return (
            <Link
              key={idx}
              to={item.path}
              className={`history-item ${isActive ? "active" : ""}`}
              style={{ textDecoration: "none" }}
            >
              {item.icon}
              <span>{item.name}</span>
            </Link>
          );
        })}
      </div>

      <div className="sidebar-footer">
        {/* Switch back to Customer Portal view */}
        <Link to="/chat" className="history-item" style={{ textDecoration: "none", marginBottom: "8px", color: "#06b6d4" }}>
          <ArrowLeftRight size={14} />
          <span>Go to Customer view</span>
        </Link>
        
        <div className="user-profile-bar">
          <div className="user-avatar" style={{ background: "var(--secondary-gradient)" }}>
            {user?.username?.substring(0, 2).toUpperCase()}
          </div>
          <div className="user-details">
            <div className="username-text">{user?.username}</div>
            <span className="role-badge" style={{ background: "rgba(6, 182, 212, 0.2)", color: "#06b6d4" }}>
              {user?.role}
            </span>
          </div>
          <button className="logout-btn" onClick={logout} title="Log Out">
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </aside>
  );
};

export default AdminSidebar;
