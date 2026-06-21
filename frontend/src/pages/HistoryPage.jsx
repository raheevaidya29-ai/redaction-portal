import { useEffect, useState } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"

function getRiskColor(level) {
  if (level === "High Risk") return "#dc2626"
  if (level === "Medium Risk") return "#d97706"
  return "#16a34a"
}

function HistoryPage() {
  const [history, setHistory] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  useEffect(() => {
    axios.get("http://localhost:8000/history")
      .then(res => setHistory(res.data))
      .catch(() => setError("Could not load history."))
      .finally(() => setLoading(false))
  }, [])

  return (
    <div className="history-wrapper">
      <div className="history-topbar">
        <h2 className="results-section-title">Processing History</h2>
        <button className="back-btn-inline" onClick={() => navigate("/")}>
          New Document
        </button>
      </div>

      <div className="history-content">
        {loading && <p className="loading">Loading history...</p>}
        {error && <div className="error">{error}</div>}

        {!loading && !error && history.length === 0 && (
          <p className="summary-text">No documents have been processed yet.</p>
        )}

        {!loading && history.length > 0 && (
          <table className="audit-table">
            <thead>
              <tr>
                <th>Filename</th>
                <th>Processed At</th>
                <th>Risk Level</th>
                <th>Entities Redacted</th>
                <th>Breakdown</th>
              </tr>
            </thead>
            <tbody>
              {history.map(item => (
                <tr key={item.id}>
                  <td>{item.filename}</td>
                  <td>{new Date(item.processed_at).toLocaleString()}</td>
                  <td>
                    <span style={{ color: getRiskColor(item.risk_level), fontWeight: 600 }}>
                      {item.risk_level}
                    </span>
                  </td>
                  <td>{item.entity_count}</td>
                  <td>
                    {Object.entries(item.breakdown).map(([type, count]) => (
                      <span key={type} className="placeholder-tag" style={{ marginRight: "0.4rem" }}>
                        {type}: {count}
                      </span>
                    ))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  )
}

export default HistoryPage