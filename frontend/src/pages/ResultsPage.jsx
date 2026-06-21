import { useState } from "react"
import { useLocation, useNavigate } from "react-router-dom"

function getRisk(count) {
  if (count >= 10) return { level: "High Risk", color: "#dc2626", percent: 100 }
  if (count >= 5) return { level: "Medium Risk", color: "#d97706", percent: 60 }
  return { level: "Low Risk", color: "#16a34a", percent: 30 }
}

function ResultsPage() {
  const location = useLocation()
  const navigate = useNavigate()
  const { result, filename } = location.state || {}
  const [activeTab, setActiveTab] = useState("transcript")

  if (!result) { navigate("/"); return null }

  const risk = getRisk(result.audit_log.length)

  const downloadTxt = () => {
    const blob = new Blob([result.redacted_text], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `redacted_${filename}`
    a.click()
    URL.revokeObjectURL(url)
  }

  const downloadCsv = () => {
    const headers = ["#,Original,Replaced With,Reason"]
    const rows = result.audit_log.map((e, i) =>
      `${i + 1},"${e.original}",${e.replacement},"${e.reason}"`
    )
    const csv = [...headers, ...rows].join("\n")
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `audit_log_${filename}.csv`
    a.click()
    URL.revokeObjectURL(url)
  }

  const tabs = [
    { id: "transcript", label: "Redacted Transcript" },
    { id: "summary", label: "Summary" },
    { id: "keypoints", label: "Key Points" },
    { id: "audit", label: `Audit Log (${result.audit_log.length})` },
  ]

  return (
    <div className="results-layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-header">
          <p className="sidebar-label">Document</p>
          <p className="sidebar-filename">{filename}</p>
        </div>

        <div className="sidebar-risk">
          <p className="sidebar-label">Risk Level</p>
          <p className="sidebar-risk-level" style={{ color: risk.color }}>{risk.level}</p>
          <div className="risk-bar-bg" style={{ marginTop: "0.5rem" }}>
            <div className="risk-bar" style={{ width: `${risk.percent}%`, background: risk.color }} />
          </div>
          <p className="sidebar-entities">{result.audit_log.length} entities redacted</p>
        </div>

        <nav className="sidebar-nav">
          <p className="sidebar-label">Sections</p>
          {tabs.map(tab => (
            <button
              key={tab.id}
              className={`sidebar-nav-item ${activeTab === tab.id ? "active" : ""}`}
              onClick={() => setActiveTab(tab.id)}
            >
              {tab.label}
            </button>
          ))}
        </nav>

        <div className="sidebar-actions">
          <p className="sidebar-label">Actions</p>
          <button className="sidebar-action-btn" onClick={downloadTxt}>
            Download Transcript
          </button>
          <button className="sidebar-action-btn" onClick={downloadCsv}>
            Download Audit Log
          </button>
          <button className="sidebar-action-btn secondary" onClick={() => navigate("/")}>
            New Document
          </button>
        </div>
      </aside>

      {/* Main Content */}
      <main className="results-main">
        <div className="results-topbar">
          <h2 className="results-section-title">
            {tabs.find(t => t.id === activeTab)?.label}
          </h2>
        </div>

        <div className="results-content">
          {activeTab === "transcript" && (
            <pre className="transcript-box">{result.redacted_text}</pre>
          )}

          {activeTab === "summary" && (
            <p className="summary-text">{result.summary}</p>
          )}

          {activeTab === "keypoints" && (
            <ul className="keypoints-list">
              {result.key_points.map((point, i) => (
                <li key={i}>{point}</li>
              ))}
            </ul>
          )}

          {activeTab === "audit" && (
            <table className="audit-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Original</th>
                  <th>Replaced With</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {result.audit_log.map((entry, i) => (
                  <tr key={i}>
                    <td>{i + 1}</td>
                    <td>{entry.original}</td>
                    <td><span className="placeholder-tag">{entry.replacement}</span></td>
                    <td>{entry.reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </main>
    </div>
  )
}

export default ResultsPage