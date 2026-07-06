import React, { useState, useEffect } from "react";
import AdminSidebar from "../components/AdminSidebar";
import API from "../services/api";
import { Plus, Edit, Trash2, Check, X, BookOpen } from "lucide-react";

const AdminKnowledgeBase = () => {
  const [faqs, setFaqs] = useState([]);
  const [loading, setLoading] = useState(true);
  
  // Modal states
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  
  // Form fields
  const [category, setCategory] = useState("");
  const [question, setQuestion] = useState("");
  const [answer, setAnswer] = useState("");
  const [keywords, setKeywords] = useState("");
  const [isActive, setIsActive] = useState(true);

  const fetchFaqs = async () => {
    try {
      const res = await API.get("/knowledge");
      setFaqs(res.data);
    } catch (err) {
      console.error("Error loading FAQs:", err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchFaqs();
  }, []);

  const openAddModal = () => {
    setEditingId(null);
    setCategory("");
    setQuestion("");
    setAnswer("");
    setKeywords("");
    setIsActive(true);
    setIsModalOpen(true);
  };

  const openEditModal = (faq) => {
    setEditingId(faq.id);
    setCategory(faq.category);
    setQuestion(faq.question);
    setAnswer(faq.answer);
    setKeywords(faq.keywords);
    setIsActive(faq.is_active);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const payload = { category, question, answer, keywords, is_active: isActive };

    try {
      if (editingId) {
        await API.put(`/knowledge/${editingId}`, payload);
      } else {
        await API.post("/knowledge", payload);
      }
      setIsModalOpen(false);
      fetchFaqs();
    } catch (err) {
      console.error("Error saving FAQ:", err);
    }
  };

  const handleDelete = async (id) => {
    if (!window.confirm("Are you sure you want to delete this FAQ entry?")) return;
    try {
      await API.delete(`/knowledge/${id}`);
      fetchFaqs();
    } catch (err) {
      console.error("Error deleting FAQ:", err);
    }
  };

  const handleToggleActive = async (faq) => {
    try {
      await API.put(`/knowledge/${faq.id}`, { is_active: !faq.is_active });
      fetchFaqs();
    } catch (err) {
      console.error("Error toggling active state:", err);
    }
  };

  return (
    <div className="admin-dashboard-container">
      <AdminSidebar />
      
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <h1 style={{ fontSize: "1.75rem", fontFamily: "var(--font-heading)" }}>FAQ & Knowledge Base Manager</h1>
            <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "4px" }}>
              Add, update, and manage FAQ content processed by the semantic retrieval fallback.
            </p>
          </div>
          <button className="new-chat-btn" onClick={openAddModal} style={{ margin: 0 }}>
            <Plus size={18} />
            Create FAQ Entry
          </button>
        </div>

        {loading ? (
          <div>Loading knowledge base...</div>
        ) : faqs.length === 0 ? (
          <div className="chart-card" style={{ textAlign: "center", padding: "40px" }}>
            <BookOpen size={40} style={{ color: "#94a3b8", marginBottom: "12px" }} />
            <h3 style={{ color: "#475569" }}>Knowledge Base Empty</h3>
            <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "4px" }}>
              Click 'Create FAQ Entry' to populate the dataset.
            </p>
          </div>
        ) : (
          <div className="admin-table-container">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Category</th>
                  <th>Question</th>
                  <th>Answer</th>
                  <th>Keywords</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {faqs.map((faq) => (
                  <tr key={faq.id}>
                    <td>#{faq.id}</td>
                    <td>
                      <span className="confidence-indicator" style={{ background: "rgba(79, 70, 229, 0.1)", color: "#4f46e5", padding: "4px 8px" }}>
                        {faq.category}
                      </span>
                    </td>
                    <td style={{ fontWeight: "600", maxWidth: "200px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={faq.question}>
                      {faq.question}
                    </td>
                    <td style={{ maxWidth: "300px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={faq.answer}>
                      {faq.answer}
                    </td>
                    <td style={{ fontSize: "0.75rem", maxWidth: "150px", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                      {faq.keywords}
                    </td>
                    <td>
                      <button
                        onClick={() => handleToggleActive(faq)}
                        className={`badge ${faq.is_active ? "resolved" : "closed"}`}
                        style={{ border: "none", cursor: "pointer", display: "flex", gap: "4px", alignItems: "center" }}
                      >
                        {faq.is_active ? <Check size={12} /> : <X size={12} />}
                        {faq.is_active ? "Active" : "Inactive"}
                      </button>
                    </td>
                    <td>
                      <div style={{ display: "flex", gap: "8px" }}>
                        <button className="logout-btn" onClick={() => openEditModal(faq)} style={{ color: "var(--color-primary)", padding: "4px" }} title="Edit">
                          <Edit size={16} />
                        </button>
                        <button className="logout-btn" onClick={() => handleDelete(faq.id)} style={{ color: "var(--danger)", padding: "4px" }} title="Delete">
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {/* Create/Edit FAQ Modal */}
        {isModalOpen && (
          <div className="modal-overlay">
            <div className="modal-content">
              <button className="close-modal-btn" onClick={() => setIsModalOpen(false)}>
                <X size={20} />
              </button>
              
              <h3 style={{ fontFamily: "var(--font-heading)", marginBottom: "20px", fontSize: "1.25rem" }}>
                {editingId ? "Edit FAQ Entry" : "Create FAQ Entry"}
              </h3>
              
              <form onSubmit={handleSubmit}>
                <div className="form-group">
                  <label className="form-label" style={{ color: "var(--text-primary-light)" }}>Category</label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ background: "none", color: "black", borderColor: "var(--border-light)" }}
                    placeholder="e.g., Billing, Returns, Support"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ color: "var(--text-primary-light)" }}>Question</label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ background: "none", color: "black", borderColor: "var(--border-light)" }}
                    placeholder="Type the customer query or question"
                    value={question}
                    onChange={(e) => setQuestion(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ color: "var(--text-primary-light)" }}>Answer</label>
                  <textarea
                    className="feedback-textarea"
                    placeholder="Provide the resolved answer..."
                    value={answer}
                    onChange={(e) => setAnswer(e.target.value)}
                    required
                    style={{ height: "100px" }}
                  />
                </div>

                <div className="form-group">
                  <label className="form-label" style={{ color: "var(--text-primary-light)" }}>Keywords (Comma separated)</label>
                  <input
                    type="text"
                    className="form-input"
                    style={{ background: "none", color: "black", borderColor: "var(--border-light)" }}
                    placeholder="e.g., order, refund, delay, track"
                    value={keywords}
                    onChange={(e) => setKeywords(e.target.value)}
                    required
                  />
                </div>

                <div className="form-group" style={{ display: "flex", alignItems: "center", gap: "8px", marginTop: "10px" }}>
                  <input
                    type="checkbox"
                    id="is_active"
                    checked={isActive}
                    onChange={(e) => setIsActive(e.target.checked)}
                    style={{ width: "16px", height: "16px", cursor: "pointer" }}
                  />
                  <label htmlFor="is_active" style={{ fontSize: "0.875rem", fontWeight: "500", cursor: "pointer" }}>
                    Activate this FAQ entry
                  </label>
                </div>

                <button type="submit" className="auth-btn" style={{ marginTop: "24px" }}>
                  {editingId ? "Save Changes" : "Create Entry"}
                </button>
              </form>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminKnowledgeBase;
