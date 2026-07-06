import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useAuth } from "./context/AuthContext";

// Import Pages
import Login from "./pages/Login";
import Register from "./pages/Register";
import Chat from "./pages/Chat";
import AdminDashboard from "./pages/AdminDashboard";
import AdminTickets from "./pages/AdminTickets";
import AdminChats from "./pages/AdminChats";
import AdminKnowledgeBase from "./pages/AdminKnowledgeBase";

// Protected Route for Customer/Logged-in Users
const ProtectedRoute = ({ children }) => {
  const { token, loading } = useAuth();
  if (loading) return <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>Loading session...</div>;
  return token ? children : <Navigate to="/login" replace />;
};

// Protected Route for Admin users only
const AdminRoute = ({ children }) => {
  const { user, token, loading } = useAuth();
  if (loading) return <div style={{ display: "flex", height: "100vh", alignItems: "center", justifyContent: "center" }}>Loading session...</div>;
  if (!token) return <Navigate to="/login" replace />;
  return user && user.role === "admin" ? children : <Navigate to="/chat" replace />;
};

function App() {
  const { token, user } = useAuth();

  return (
    <Routes>
      {/* Public Auth Routes */}
      <Route 
        path="/login" 
        element={token ? (user?.role === "admin" ? <Navigate to="/admin" /> : <Navigate to="/chat" />) : <Login />} 
      />
      <Route 
        path="/register" 
        element={token ? (user?.role === "admin" ? <Navigate to="/admin" /> : <Navigate to="/chat" />) : <Register />} 
      />

      {/* Customer Routes */}
      <Route 
        path="/chat" 
        element={
          <ProtectedRoute>
            <Chat />
          </ProtectedRoute>
        } 
      />

      {/* Admin Route Layouts */}
      <Route 
        path="/admin" 
        element={
          <AdminRoute>
            <AdminDashboard />
          </AdminRoute>
        } 
      />
      <Route 
        path="/admin/tickets" 
        element={
          <AdminRoute>
            <AdminTickets />
          </AdminRoute>
        } 
      />
      <Route 
        path="/admin/chats" 
        element={
          <AdminRoute>
            <AdminChats />
          </AdminRoute>
        } 
      />
      <Route 
        path="/admin/faq" 
        element={
          <AdminRoute>
            <AdminKnowledgeBase />
          </AdminRoute>
        } 
      />

      {/* Wildcard Fallbacks */}
      <Route 
        path="*" 
        element={token ? (user?.role === "admin" ? <Navigate to="/admin" /> : <Navigate to="/chat" />) : <Navigate to="/login" />} 
      />
    </Routes>
  );
}

export default App;
