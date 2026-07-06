import React, { useState, useEffect, useRef } from "react";
import AdminSidebar from "../components/AdminSidebar";
import API from "../services/api";
import { useAuth } from "../context/AuthContext";
import {
  Send,
  MessageSquare,
  User,
  Bot,
  UserCheck,
  AlertCircle,
  CheckCircle,
  HelpCircle,
  FileText
} from "lucide-react";

const AdminChats = () => {
  const { user } = useAuth();
  const [tickets, setTickets] = useState([]);
  const [selectedTicket, setSelectedTicket] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState("");
  
  const messagesEndRef = useRef(null);
  const pollingRef = useRef(null);

  // Scroll to bottom
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  // Fetch all tickets to find escalated chats
  const fetchEscalatedTickets = async (selectFirst = false) => {
    try {
      const res = await API.get("/tickets");
      // Filter tickets that are open or in progress
      const activeTickets = res.data.filter(t => t.status === "open" || t.status === "in_progress");
      setTickets(activeTickets);
      
      if (selectFirst && activeTickets.length > 0) {
        handleSelectTicket(activeTickets[0]);
      }
    } catch (err) {
      console.error("Error loading tickets:", err);
    } finally {
      setLoading(false);
    }
  };

  // Fetch individual conversation log
  const fetchConversationDetail = async (convId) => {
    try {
      const res = await API.get(`/chat/conversations/${convId}`);
      setMessages(res.data.messages);
    } catch (err) {
      console.error("Error loading conversation detail:", err);
    }
  };

  const handleSelectTicket = (ticket) => {
    setSelectedTicket(ticket);
    fetchConversationDetail(ticket.conversation_id);
    startPolling(ticket.conversation_id);
    
    // Auto-update ticket status to in_progress and assign to current admin if open
    if (ticket.status === "open") {
      updateTicketState(ticket.id, { status: "in_progress", assigned_agent_id: user.id });
    }
  };

  const startPolling = (convId) => {
    stopPolling();
    pollingRef.current = setInterval(() => {
      fetchConversationDetail(convId);
    }, 3000);
  };

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const updateTicketState = async (ticketId, payload) => {
    try {
      const res = await API.put(`/tickets/${ticketId}`, payload);
      // Refresh tickets list
      fetchEscalatedTickets();
      // Keep selected ticket sync
      if (selectedTicket && selectedTicket.id === ticketId) {
        setSelectedTicket(res.data);
      }
    } catch (err) {
      console.error("Error updating ticket:", err);
    }
  };

  const handleSendAgentReply = async (e) => {
    e.preventDefault();
    if (!inputText.trim() || !selectedTicket) return;
    
    setSending(true);
    setErrorText("");
    
    try {
      await API.post("/chat/message-agent", {
        conversation_id: selectedTicket.conversation_id,
        content: inputText
      });
      setInputText("");
      // Fetch latest messages immediately
      await fetchConversationDetail(selectedTicket.conversation_id);
    } catch (err) {
      console.error("Error sending agent message:", err);
      setErrorText("Failed to send reply to user.");
    } finally {
      setSending(false);
    }
  };

  const handleResolveTicket = async () => {
    if (!selectedTicket) return;
    try {
      await updateTicketState(selectedTicket.id, { status: "resolved" });
      setSelectedTicket(null);
      setMessages([]);
      stopPolling();
      fetchEscalatedTickets();
    } catch (err) {
      console.error("Error resolving ticket:", err);
    }
  };

  useEffect(() => {
    fetchEscalatedTickets(true);
    return () => stopPolling();
  }, []);

  return (
    <div className="admin-dashboard-container">
      <AdminSidebar />
      
      <div className="admin-chats-panel">
        {/* Escalated conversations list */}
        <aside className="tickets-sidebar">
          <div className="tickets-list-header">
            <h3 style={{ fontSize: "1rem", fontFamily: "var(--font-heading)" }}>Escalated Sessions</h3>
            <span style={{ fontSize: "0.75rem", color: "#64748b" }}>Active agent takeovers</span>
          </div>
          
          <div className="tickets-list-scroll">
            {loading ? (
              <div style={{ textAlign: "center", color: "#64748b", marginTop: "20px", fontSize: "0.875rem" }}>
                Loading sessions...
              </div>
            ) : tickets.length === 0 ? (
              <div style={{ textAlign: "center", color: "#64748b", marginTop: "40px", padding: "0 16px", fontSize: "0.875rem" }}>
                No active escalated sessions. Good job!
              </div>
            ) : (
              tickets.map((t) => {
                const isActive = selectedTicket?.id === t.id;
                return (
                  <button
                    key={t.id}
                    className={`ticket-item ${isActive ? "active" : ""}`}
                    onClick={() => handleSelectTicket(t)}
                  >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: "4px" }}>
                      <span style={{ fontWeight: "600", fontSize: "0.875rem", color: "#0f172a" }}>
                        Chat #{t.conversation_id}
                      </span>
                      <span className={`badge ${t.priority}`}>{t.priority}</span>
                    </div>
                    <p style={{ fontSize: "0.8rem", color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", marginBottom: "4px" }}>
                      {t.issue_summary}
                    </p>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: "0.75rem", color: "#94a3b8" }}>
                      <span>User: {t.user?.username || `ID ${t.user_id}`}</span>
                      <span className={`badge ${t.status}`} style={{ fontSize: "0.65rem", padding: "2px 4px" }}>
                        {t.status.replace("_", " ")}
                      </span>
                    </div>
                  </button>
                )
              })
            )}
          </div>
        </aside>

        {/* Conversation takeover viewport */}
        <section className="main-content" style={{ background: "#f8fafc" }}>
          {selectedTicket ? (
            <>
              <header className="chat-header">
                <div className="chat-title-container">
                  <h3 style={{ fontSize: "1.05rem" }}>
                    Live Chat Takeover (Chat #{selectedTicket.conversation_id})
                  </h3>
                  <span className="chat-subtitle" style={{ color: "var(--color-secondary)", fontWeight: "600" }}>
                    Assigned Agent: {selectedTicket.assigned_agent?.username || "Unassigned"}
                  </span>
                </div>
                
                <button
                  className="escalate-btn"
                  onClick={handleResolveTicket}
                  style={{ borderColor: "var(--success)", color: "var(--success)", background: "rgba(16, 185, 129, 0.05)" }}
                >
                  <CheckCircle size={16} />
                  Mark Ticket Resolved
                </button>
              </header>

              {/* Message scroll container */}
              <div className="chat-messages-container" style={{ flex: 1 }}>
                {messages.map((m) => {
                  const isCustomer = m.sender === "customer";
                  const isAgent = m.sender === "agent";
                  
                  return (
                    <div key={m.id} className={`message-row ${m.sender}`}>
                      <div className="message-bubble">
                        <div style={{ display: "flex", gap: "8px", alignItems: "flex-start", marginBottom: "4px" }}>
                          {isCustomer ? (
                            <User size={14} style={{ color: "white", marginTop: "2px" }} />
                          ) : (
                            isAgent ? (
                              <UserCheck size={14} style={{ color: "white", marginTop: "2px" }} />
                            ) : (
                              <Bot size={14} style={{ color: "var(--color-primary)", marginTop: "2px" }} />
                            )
                          )}
                          <span style={{ whiteSpace: "pre-wrap" }}>
                            {m.content.replace(/\*\*(.*?)\*\*/g, "$1")}
                          </span>
                        </div>
                        
                        <div className="message-meta">
                          <span>
                            {new Date(m.created_at).toLocaleTimeString([], {
                              hour: "2-digit",
                              minute: "2-digit"
                            })}
                          </span>
                          {m.prediction && isCustomer && (
                            <span className="confidence-indicator" title="NLP Intent Classification Statistics">
                              Detected: {m.prediction.predicted_intent.replace("_", " ")} ({Math.round(m.prediction.confidence * 100)}%)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {errorText && (
                <div style={{ background: "rgba(239, 68, 68, 0.1)", padding: "8px 24px", color: "#ef4444", fontSize: "0.875rem", borderTop: "1px solid rgba(239, 68, 68, 0.2)" }}>
                  {errorText}
                </div>
              )}

              {/* Agent Chat Input form */}
              <div className="chat-input-container">
                <form className="chat-input-form" onSubmit={handleSendAgentReply}>
                  <input
                    type="text"
                    className="chat-input-field"
                    placeholder="Type your response to the customer..."
                    value={inputText}
                    onChange={(e) => setInputText(e.target.value)}
                    disabled={sending}
                  />
                  <button type="submit" className="chat-send-btn" style={{ background: "var(--secondary-gradient)" }} disabled={!inputText.trim() || sending}>
                    <Send size={16} />
                  </button>
                </form>
              </div>
            </>
          ) : (
            <div style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", color: "#64748b" }}>
              <HelpCircle size={48} style={{ strokeWidth: 1.5, marginBottom: "16px" }} />
              <h3>No Escalated Chat Selected</h3>
              <p style={{ fontSize: "0.875rem", marginTop: "4px" }}>
                Select an active escalated support session from the sidebar to take over.
              </p>
            </div>
          )}
        </section>
      </div>
    </div>
  );
};

export default AdminChats;
