import React, { useState, useEffect, useRef } from "react";
import { useAuth } from "../context/AuthContext";
import API from "../services/api";
import {
  MessageSquare,
  Plus,
  Send,
  LogOut,
  User,
  Bot,
  UserCheck,
  AlertCircle,
  Star,
  CheckCircle,
  HelpCircle,
} from "lucide-react";

const Chat = () => {
  const { user, logout } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConv, setActiveConv] = useState(null);
  const [messages, setMessages] = useState([]);
  const [inputText, setInputText] = useState("");
  
  // UI States
  const [loadingHistory, setLoadingHistory] = useState(true);
  const [botTyping, setBotTyping] = useState(false);
  const [errorText, setErrorText] = useState("");
  
  // Feedback Rating Panel state
  const [showFeedback, setShowFeedback] = useState(false);
  const [rating, setRating] = useState(0);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [feedbackSubmitted, setFeedbackSubmitted] = useState(false);

  const messagesEndRef = useRef(null);
  const pollingRef = useRef(null);

  // Suggested Questions
  const suggestions = [
    "Where is my order?",
    "I want a refund",
    "My payment failed",
    "I want to return a product",
    "Connect me to a human agent"
  ];

  // Scroll to bottom helper
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, botTyping, showFeedback]);

  // Fetch Conversations List on mount
  const fetchConversations = async (selectFirst = false) => {
    try {
      const res = await API.get("/chat/conversations");
      setConversations(res.data);
      if (selectFirst && res.data.length > 0) {
        handleSelectConversation(res.data[0].id);
      }
    } catch (err) {
      console.error("Error loading chat history:", err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchConversations();
    return () => {
      if (pollingRef.current) clearInterval(pollingRef.current);
    };
  }, []);

  // Fetch individual conversation detail
  const fetchConversationDetail = async (id) => {
    try {
      const res = await API.get(`/chat/conversations/${id}`);
      setActiveConv(res.data);
      setMessages(res.data.messages);
      
      // Determine whether we should offer feedback
      // Show feedback panel if resolved and no feedback has been submitted
      const isResolved = res.data.status === "resolved";
      setShowFeedback(isResolved && !feedbackSubmitted);
      
      // If conversation is escalated, start HTTP short-polling
      if (res.data.status === "escalated") {
        startPolling(id);
      } else {
        stopPolling();
      }
    } catch (err) {
      console.error("Error loading conversation detail:", err);
      setErrorText("Failed to retrieve chat messages.");
    }
  };

  // Poll escalated conversation every 3 seconds for agent replies
  const startPolling = (convId) => {
    stopPolling();
    pollingRef.current = setInterval(async () => {
      try {
        const res = await API.get(`/chat/conversations/${convId}`);
        // Only update message state if a new message has arrived to prevent flashing
        if (res.data.messages.length !== messages.length) {
          setMessages(res.data.messages);
          setActiveConv(res.data);
          if (res.data.status !== "escalated") {
            // Stop polling if status changed (e.g. agent resolved the ticket)
            stopPolling();
            if (res.data.status === "resolved") {
              setShowFeedback(true);
            }
          }
        }
      } catch (err) {
        console.error("Error polling messages:", err);
      }
    }, 3000);
  };

  const stopPolling = () => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  };

  const handleSelectConversation = (id) => {
    setFeedbackSubmitted(false);
    fetchConversationDetail(id);
  };

  // Start new conversation session
  const handleStartNewChat = () => {
    setActiveConv(null);
    setMessages([]);
    setErrorText("");
    setShowFeedback(false);
    setFeedbackSubmitted(false);
    stopPolling();
  };

  // Send message
  const handleSendMessage = async (textToSend) => {
    const text = textToSend || inputText;
    if (!text.strip && !text.trim()) return;

    setErrorText("");
    if (!textToSend) setInputText("");

    // 1. Add user message locally for responsive feeling
    const tempUserMsg = {
      id: Date.now(),
      sender: "customer",
      content: text,
      created_at: new Date().toISOString()
    };
    setMessages((prev) => [...prev, tempUserMsg]);
    
    // Trigger typing state
    setBotTyping(true);

    try {
      // 2. Dispatch payload to API
      const response = await API.post("/chat/message", {
        content: text,
        conversation_id: activeConv ? activeConv.id : null
      });

      // 3. Update active conversation ID and load response
      const botMsg = response.data;
      
      // Delay bot message slightly to look like realistic processing
      setTimeout(async () => {
        setBotTyping(false);
        // Refresh conversations list to update sidebar titles
        await fetchConversations();
        
        // If it was a new chat, fetch conversation detail to establish polling/id
        if (!activeConv) {
          handleSelectConversation(botMsg.conversation_id);
        } else {
          // If existing chat, fetch updated detail directly to capture context edits
          fetchConversationDetail(activeConv.id);
        }
      }, 700);

    } catch (err) {
      console.error("Error sending message:", err);
      setBotTyping(false);
      setErrorText("Failed to deliver message. Check internet connection.");
    }
  };

  // Trigger manual escalation to human
  const handleEscalateToHuman = async () => {
    if (!activeConv) return;
    try {
      await API.post("/tickets", {
        conversation_id: activeConv.id,
        issue_summary: "User manually requested live support agent takeover.",
        priority: "high"
      });
      // Refresh conversation details (starts polling for agent messages)
      fetchConversationDetail(activeConv.id);
      fetchConversations();
    } catch (err) {
      console.error("Error escalating chat:", err);
      setErrorText("Could not initiate escalation ticket.");
    }
  };

  // Submit satisfaction rating feedback
  const handleFeedbackSubmit = async () => {
    if (rating === 0) return;
    try {
      await API.post("/chat/feedback", {
        conversation_id: activeConv.id,
        rating: rating,
        comment: comment || ""
      });
      setFeedbackSubmitted(true);
      setShowFeedback(false);
      // Refresh conversation details to show status resolved
      fetchConversationDetail(activeConv.id);
      fetchConversations();
    } catch (err) {
      console.error("Error submitting rating feedback:", err);
    }
  };

  return (
    <div className="app-container">
      {/* Sidebar navigation */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <div style={{ padding: "8px", background: "rgba(168, 85, 247, 0.2)", borderRadius: "8px", color: "#a855f7" }}>
            <MessageSquare size={22} />
          </div>
          <span className="logo-text">AI Support Assistant</span>
        </div>

        <button className="new-chat-btn" onClick={handleStartNewChat}>
          <Plus size={18} />
          New Conversation
        </button>

        <div className="history-container">
          <div className="history-title">Chat History</div>
          {loadingHistory ? (
            <div style={{ textAlign: "center", color: "#64748b", fontSize: "0.875rem", marginTop: "20px" }}>
              Loading chats...
            </div>
          ) : conversations.length === 0 ? (
            <div style={{ textAlign: "center", color: "#64748b", fontSize: "0.875rem", marginTop: "20px", padding: "0 10px" }}>
              No previous chats found.
            </div>
          ) : (
            conversations.map((c) => (
              <button
                key={c.id}
                className={`history-item ${activeConv?.id === c.id ? "active" : ""}`}
                onClick={() => handleSelectConversation(c.id)}
              >
                <MessageSquare size={14} style={{ opacity: 0.7 }} />
                <div style={{ overflow: "hidden", textOverflow: "ellipsis" }}>{c.title}</div>
              </button>
            ))
          )}
        </div>

        {/* Sidebar user footer */}
        <div className="sidebar-footer">
          <div className="user-profile-bar">
            <div className="user-avatar">
              {user?.username?.substring(0, 2).toUpperCase()}
            </div>
            <div className="user-details">
              <div className="username-text">{user?.username}</div>
              <span className="role-badge">{user?.role}</span>
            </div>
            <button className="logout-btn" onClick={logout} title="Log Out">
              <LogOut size={16} />
            </button>
          </div>
        </div>
      </aside>

      {/* Main chat viewport */}
      <main className="main-content">
        <header className="chat-header">
          <div className="chat-title-container">
            <h3 style={{ fontSize: "1.05rem" }}>
              {activeConv ? activeConv.title : "New Support Session"}
            </h3>
            {activeConv && (
              <span className="chat-subtitle">
                Status:{" "}
                <span
                  style={{
                    color:
                      activeConv.status === "escalated"
                        ? "var(--color-secondary)"
                        : activeConv.status === "resolved"
                        ? "var(--success)"
                        : "var(--color-primary)",
                    fontWeight: "600",
                    textTransform: "capitalize",
                  }}
                >
                  {activeConv.status === "escalated" ? "Escalated to Support Agent" : activeConv.status}
                </span>
              </span>
            )}
          </div>

          {activeConv && activeConv.status === "active" && (
            <button className="escalate-btn" onClick={handleEscalateToHuman}>
              <UserCheck size={16} />
              Connect to Live Agent
            </button>
          )}
        </header>

        {/* Chat message scrolling stream */}
        <div className="chat-messages-container">
          {!activeConv && messages.length === 0 ? (
            <div className="welcome-screen">
              <div className="welcome-logo-container">
                <Bot size={40} />
              </div>
              <h2 className="welcome-title">How can I help you today?</h2>
              <p className="welcome-subtitle">
                I am your automated AI support. I can track order status, process refunds, cancellations, and handle FAQ lookups. If I don't know the answer, I will escalate to a live agent.
              </p>
              
              <div className="suggestions-grid">
                {suggestions.map((s, idx) => (
                  <button
                    key={idx}
                    className="suggestion-pill"
                    onClick={() => handleSendMessage(s)}
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              {messages.map((m) => {
                const isCustomer = m.sender === "customer";
                const isAgent = m.sender === "agent";
                
                return (
                  <div key={m.id} className={`message-row ${m.sender}`}>
                    <div className="message-bubble">
                      <div style={{ display: "flex", gap: "8px", alignItems: "flex-start", marginBottom: "4px" }}>
                        {!isCustomer && (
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
                        {m.prediction && !isCustomer && (
                          <span className="confidence-indicator" title="Intent Confidence Score">
                            AI Intent: {m.prediction.predicted_intent.replace("_", " ")} ({Math.round(m.prediction.confidence * 100)}%)
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}

              {/* Bot typing bouncing dots */}
              {botTyping && (
                <div className="message-row bot">
                  <div className="message-bubble">
                    <div className="typing-indicator">
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                      <div className="typing-dot"></div>
                    </div>
                  </div>
                </div>
              )}
              
              {/* Escalated notification badge */}
              {activeConv?.status === "escalated" && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "rgba(6, 182, 212, 0.08)", border: "1px solid rgba(6, 182, 212, 0.2)", borderRadius: "8px", padding: "12px", color: "var(--color-secondary)", fontSize: "0.875rem", margin: "10px 0" }}>
                  <AlertCircle size={16} />
                  <span>Your chat is escalated. An agent will respond here shortly. (Auto-refresh active)</span>
                </div>
              )}

              {/* In-chat feedback rating panel */}
              {showFeedback && (
                <div className="feedback-panel">
                  <h4 style={{ fontFamily: "var(--font-heading)", marginBottom: "4px" }}>Rate Chatbot Assistance</h4>
                  <p style={{ fontSize: "0.825rem", color: "var(--text-secondary-light)" }}>Help us train our NLP intent models by rating this conversation.</p>
                  
                  <div className="rating-stars">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star-btn ${(hoverRating || rating) >= star ? "active" : ""}`}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                      >
                        <Star fill={(hoverRating || rating) >= star ? "currentColor" : "none"} size={24} />
                      </button>
                    ))}
                  </div>

                  <textarea
                    className="feedback-textarea"
                    placeholder="Provide any additional comments (optional)..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />

                  <button className="feedback-submit-btn" onClick={handleFeedbackSubmit} disabled={rating === 0}>
                    Submit Feedback & Resolve
                  </button>
                </div>
              )}

              {feedbackSubmitted && (
                <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: "8px", background: "rgba(16, 185, 129, 0.1)", border: "1px solid var(--success)", borderRadius: "8px", padding: "12px", color: "var(--success)", fontSize: "0.875rem", margin: "10px 0" }}>
                  <CheckCircle size={16} />
                  <span>Thank you! Your feedback has been logged, and this chat is marked resolved.</span>
                </div>
              )}

              <div ref={messagesEndRef} />
            </>
          )}
        </div>

        {/* Error notification banner */}
        {errorText && (
          <div style={{ background: "rgba(239, 68, 68, 0.1)", padding: "8px 24px", color: "#ef4444", fontSize: "0.875rem", borderTop: "1px solid rgba(239, 68, 68, 0.2)", display: "flex", alignItems: "center", gap: "8px" }}>
            <AlertCircle size={14} />
            <span>{errorText}</span>
          </div>
        )}

        {/* Input container */}
        <div className="chat-input-container">
          <form
            className="chat-input-form"
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
          >
            <input
              type="text"
              className="chat-input-field"
              placeholder={activeConv?.status === "resolved" ? "This conversation has been resolved." : "Ask a question..."}
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={activeConv?.status === "resolved"}
            />
            <button
              type="submit"
              className="chat-send-btn"
              disabled={!inputText.trim() || activeConv?.status === "resolved"}
            >
              <Send size={16} />
            </button>
          </form>
        </div>
      </main>
    </div>
  );
};

export default Chat;
