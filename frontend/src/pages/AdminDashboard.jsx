import React, { useState, useEffect } from "react";
import AdminSidebar from "../components/AdminSidebar";
import API from "../services/api";
import {
  MessageCircle,
  TrendingUp,
  AlertTriangle,
  Award,
  Zap,
  Smile,
  Activity,
  Cpu
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  BarChart,
  Bar,
  Cell,
  PieChart,
  Pie
} from "recharts";

const AdminDashboard = () => {
  const [metrics, setMetrics] = useState(null);
  const [intentsData, setIntentsData] = useState([]);
  const [volumeData, setVolumeData] = useState([]);
  const [resEscData, setResEscData] = useState([]);
  const [csatData, setCsatData] = useState([]);
  const [mlMetrics, setMlMetrics] = useState(null);
  const [loading, setLoading] = useState(true);

  // Custom Colors
  const COLORS = ["#4f46e5", "#06b6d4", "#a855f7", "#10b981", "#f59e0b", "#ef4444", "#3b82f6"];
  const STATUS_COLORS = {
    active: "#4f46e5",
    escalated: "#f59e0b",
    resolved: "#10b981"
  };

  const fetchDashboardData = async () => {
    try {
      const [overviewRes, intentsRes, volumeRes, resEscRes, csatRes, mlRes] = await Promise.all([
        API.get("/analytics/overview"),
        API.get("/analytics/intents"),
        API.get("/analytics/conversations"),
        API.get("/analytics/resolution-escalation"),
        API.get("/analytics/csat"),
        API.get("/analytics/evaluation")
      ]);

      setMetrics(overviewRes.data);
      setIntentsData(intentsRes.data);
      setVolumeData(volumeRes.data);
      setResEscData(resEscRes.data);
      setCsatData(csatRes.data);
      setMlMetrics(mlRes.data);
    } catch (error) {
      console.error("Error loading dashboard statistics:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="admin-dashboard-container">
        <AdminSidebar />
        <div style={{ flex: 1, display: "flex", alignItems: "center", justifyItems: "center", justifyContent: "center" }}>
          <h3>Loading dashboard analytics...</h3>
        </div>
      </div>
    );
  }

  // Format Recharts Pie Chart Data
  const pieChartData = resEscData.map((item) => ({
    name: item.status.charAt(0).toUpperCase() + item.status.slice(1),
    value: item.count,
    color: STATUS_COLORS[item.status] || "#64748b"
  }));

  return (
    <div className="admin-dashboard-container">
      <AdminSidebar />
      
      <main className="admin-main">
        <div className="admin-header">
          <div>
            <h1 style={{ fontSize: "1.75rem", fontFamily: "var(--font-heading)" }}>Analytics Overview</h1>
            <p style={{ color: "#64748b", fontSize: "0.875rem", marginTop: "4px" }}>
              Monitor conversation volume, model accuracy, and resolution status.
            </p>
          </div>
          <button className="new-chat-btn" onClick={fetchDashboardData} style={{ margin: 0, padding: "8px 16px", background: "white", color: "var(--text-primary-light)", borderColor: "var(--border-light)" }}>
            <Activity size={14} />
            Refresh Data
          </button>
        </div>

        {/* Stats metrics cards */}
        <div className="stats-grid">
          <div className="metric-card">
            <div>
              <div className="metric-label">Total Chats</div>
              <div className="metric-value">{metrics?.total_conversations}</div>
            </div>
            <div className="metric-icon-box" style={{ background: "rgba(79, 70, 229, 0.1)", color: "#4f46e5" }}>
              <MessageCircle size={24} />
            </div>
          </div>

          <div className="metric-card">
            <div>
              <div className="metric-label">Resolution Rate</div>
              <div className="metric-value">{Math.round(metrics?.resolution_rate * 100)}%</div>
            </div>
            <div className="metric-icon-box" style={{ background: "rgba(16, 185, 129, 0.1)", color: "#10b981" }}>
              <TrendingUp size={24} />
            </div>
          </div>

          <div className="metric-card">
            <div>
              <div className="metric-label">Escalated Tickets</div>
              <div className="metric-value">{metrics?.escalated_queries}</div>
            </div>
            <div className="metric-icon-box" style={{ background: "rgba(245, 158, 11, 0.1)", color: "#f59e0b" }}>
              <AlertTriangle size={24} />
            </div>
          </div>

          <div className="metric-card">
            <div>
              <div className="metric-label">Avg Intent Conf.</div>
              <div className="metric-value">{Math.round(metrics?.average_confidence * 100)}%</div>
            </div>
            <div className="metric-icon-box" style={{ background: "rgba(168, 85, 247, 0.1)", color: "#a855f7" }}>
              <Zap size={24} />
            </div>
          </div>

          <div className="metric-card">
            <div>
              <div className="metric-label">Avg Customer CSAT</div>
              <div className="metric-value">{metrics?.customer_satisfaction.toFixed(1)} / 5.0</div>
            </div>
            <div className="metric-icon-box" style={{ background: "rgba(6, 182, 212, 0.1)", color: "#06b6d4" }}>
              <Smile size={24} />
            </div>
          </div>
        </div>

        {/* Recharts Grid */}
        <div className="charts-grid">
          {/* Chat Volume Over Time */}
          <div className="chart-card">
            <h3 className="chart-title">Chat Volume (Daily)</h3>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <AreaChart data={volumeData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="date" />
                  <YAxis />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#4f46e5" fillOpacity={0.2} fill="#4f46e5" name="Chats count" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Intent Distribution */}
          <div className="chart-card">
            <h3 className="chart-title">Intent Distribution (Detected)</h3>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={intentsData} layout="vertical" margin={{ top: 10, right: 30, left: 40, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis type="number" />
                  <YAxis type="category" dataKey="intent" tickFormatter={(v) => v.replace("_", " ")} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#06b6d4" radius={[0, 4, 4, 0]}>
                    {intentsData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Resolution vs Escalation */}
          <div className="chart-card">
            <h3 className="chart-title">Resolution Breakdown</h3>
            <div style={{ width: "100%", height: 300, display: "flex", alignItems: "center", justifyContent: "center" }}>
              {pieChartData.length === 0 ? (
                <div style={{ color: "#64748b" }}>No data recorded</div>
              ) : (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieChartData}
                      cx="50%"
                      cy="50%"
                      labelLine={true}
                      label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                      outerRadius={80}
                      fill="#8884d8"
                      dataKey="value"
                    >
                      {pieChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </PieChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>

          {/* Customer Satisfaction Scores */}
          <div className="chart-card">
            <h3 className="chart-title">Satisfaction Ratings (CSAT)</h3>
            <div style={{ width: "100%", height: 300 }}>
              <ResponsiveContainer>
                <BarChart data={csatData} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="rating" tickFormatter={(v) => `${v} Star`} />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#a855f7" radius={[4, 4, 0, 0]} name="Rating count">
                    {csatData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[(index + 3) % COLORS.length]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* Machine Learning Model Performance Audit Card */}
        {mlMetrics && (
          <div className="chart-card" style={{ marginBottom: "32px" }}>
            <div style={{ display: "flex", gap: "10px", alignItems: "center", marginBottom: "16px", borderBottom: "1px solid var(--border-light)", paddingBottom: "10px" }}>
              <Cpu style={{ color: "var(--color-primary)" }} size={22} />
              <h3 style={{ margin: 0, fontSize: "1.1rem", color: "var(--text-primary-light)" }}>
                NLP Intent Classifier Model Audit (B.Tech CSE Project Evaluation)
              </h3>
            </div>
            
            <p style={{ fontSize: "0.875rem", color: "#64748b", marginBottom: "20px" }}>
              The current intent classifier was validated against a stratified 15% testing split using an offline Logistic Regression estimator. Below are the actual machine-measured model metrics:
            </p>
            
            <div className="stats-grid" style={{ gap: "16px", marginBottom: "24px" }}>
              <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-light)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", color: "#64748b" }}>Test Accuracy</div>
                <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#4f46e5", marginTop: "4px" }}>{(mlMetrics.accuracy * 100).toFixed(1)}%</div>
              </div>
              <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-light)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", color: "#64748b" }}>Weighted Precision</div>
                <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#06b6d4", marginTop: "4px" }}>{(mlMetrics.precision * 100).toFixed(1)}%</div>
              </div>
              <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-light)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", color: "#64748b" }}>Weighted Recall</div>
                <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#10b981", marginTop: "4px" }}>{(mlMetrics.recall * 100).toFixed(1)}%</div>
              </div>
              <div style={{ padding: "16px", background: "#f8fafc", borderRadius: "8px", border: "1px solid var(--border-light)", textAlign: "center" }}>
                <div style={{ fontSize: "0.75rem", fontWeight: "600", textTransform: "uppercase", color: "#64748b" }}>Weighted F1-Score</div>
                <div style={{ fontSize: "1.5rem", fontWeight: "700", color: "#a855f7", marginTop: "4px" }}>{(mlMetrics.f1_score * 100).toFixed(1)}%</div>
              </div>
            </div>

            {/* Expandable Per-class accuracy parameters */}
            <h4 style={{ fontFamily: "var(--font-heading)", fontSize: "0.95rem", marginBottom: "12px" }}>Per-Intent Classification Performance</h4>
            <div className="admin-table-container" style={{ maxHeight: "250px", overflowY: "auto", marginBottom: "20px" }}>
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Intent Category</th>
                    <th>Precision</th>
                    <th>Recall</th>
                    <th>F1-Score</th>
                    <th>Support (Test items)</th>
                  </tr>
                </thead>
                <tbody>
                  {Object.entries(mlMetrics.intent_metrics).map(([intent, values]) => (
                    <tr key={intent}>
                      <td style={{ fontWeight: "600" }}>{intent.replace("_", " ")}</td>
                      <td>{(values.precision * 100).toFixed(0)}%</td>
                      <td>{(values.recall * 100).toFixed(0)}%</td>
                      <td>{(values.f1_score * 100).toFixed(0)}%</td>
                      <td>{values.support}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default AdminDashboard;
