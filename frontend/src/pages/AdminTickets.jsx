import React, { useState, useEffect } from "react";
import AdminSidebar from "../components/AdminSidebar";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import { Ticket, UserCheck, Calendar } from "lucide-react";

const AdminTickets = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchTickets = async () => {
    try {
      const res = await API.get("/tickets");
      setTickets(res.data);
    } catch (err) {
      console.error("Error fetching tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateTicket = async (ticketId, payload) => {
    try {
      await API.put(`/tickets/${ticketId}`, payload);
      fetchTickets();
    } catch (err) {
      console.error("Error updating ticket details:", err);
    }
  };

  const handleTakeOver = (ticketId) => {
    handleUpdateTicket(ticketId, { assigned_agent_id: user.id, status: "in_progress" });
  };

  useEffect(() => {
    fetchTickets();
  }, []);

  return (
    <div className="admin-dashboard-container">
      <AdminSidebar />
      
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <h1 style={{ fontSize: "1.75rem", fontFamily: "var(--font-heading)" }}>Support Tickets</h1>
            <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "4px" }}>
              Review all escalated customer sessions and update assignment details.
            </p>
          </div>
        </div>

        {loading ? (
          <div>Loading ticket records...</div>
        ) : tickets.length === 0 ? (
          <div className="chart-card" style={{ textAlign: "center", padding: "40px" }}>
            <Ticket size={40} style={{ color: "#94a3b8", marginBottom: "12px" }} />
            <h3 style={{ color: "#475569" }}>No Support Tickets Recorded</h3>
            <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "4px" }}>
              Customers have not triggered any human agent escalation.
            </p>
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Ticket ID</th>
                  <th>Customer</th>
                  <th>Detected Intent</th>
                  <th>Issue Summary</th>
                  <th>Priority</th>
                  <th>Status</th>
                  <th>Assigned Agent</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {tickets.map((t) => (
                  <tr key={t.id}>
                    <td style={{ fontWeight: "600" }}>Ticket #{t.id} (Chat #{t.conversation_id})</td>
                    <td>{t.user?.username || `ID ${t.user_id}`}</td>
                    <td>
                      <span className="confidence-indicator" style={{ textTransform: "capitalize" }}>
                        {t.detected_intent ? t.detected_intent.replace("_", " ") : "N/A"}
                      </span>
                    </td>
                    <td style={{ maxWidth: "250px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={t.issue_summary}>
                      {t.issue_summary}
                    </td>
                    <td>
                      <select
                        value={t.priority}
                        onChange={(e) => handleUpdateTicket(t.id, { priority: e.target.value })}
                        className="badge"
                        style={{ border: "none", outline: "none", cursor: "pointer", display: "inline-block" }}
                      >
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                      </select>
                    </td>
                    <td>
                      <span className={`badge ${t.status}`}>
                        {t.status.replace("_", " ")}
                      </span>
                    </td>
                    <td>
                      {t.assigned_agent ? (
                        <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
                          <UserCheck size={14} style={{ color: "var(--success)" }} />
                          <span style={{ fontWeight: "500" }}>{t.assigned_agent.username}</span>
                        </div>
                      ) : (
                        <span style={{ color: "#94a3b8", fontStyle: "italic" }}>Unassigned</span>
                      )}
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        {t.assigned_agent_id !== user.id && t.status !== "resolved" && t.status !== "closed" && (
                          <button
                            className="suggestion-pill"
                            onClick={() => handleTakeOver(t.id)}
                            style={{ padding: "4px 8px", fontSize: "0.75rem", margin: 0 }}
                          >
                            Claim Chat
                          </button>
                        )}
                        {t.status !== "resolved" && t.status !== "closed" && (
                          <button
                            className="suggestion-pill"
                            onClick={() => handleUpdateTicket(t.id, { status: "resolved" })}
                            style={{ padding: "4px 8px", fontSize: "0.75rem", margin: 0, borderColor: "var(--success)", color: "var(--success)" }}
                          >
                            Resolve
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminTickets;
