import { useState } from "react"
import { useNavigate } from "react-router-dom"
import axios from "axios"

function UploadPage() {
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const navigate = useNavigate()

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
  }

  const handleUpload = async () => {
    if (!file) { setError("Please select a file first."); return }
    const formData = new FormData()
    formData.append("file", file)
    setLoading(true)
    setError(null)
    try {
      const response = await axios.post("http://localhost:8000/process", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      navigate("/results", { state: { result: response.data, filename: file.name } })
    } catch (err) {
      setError(err.response?.data?.detail || "Something went wrong. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-box">
      <div className="upload-icon">
        <svg width="40" height="40" viewBox="0 0 24 24" fill="none" stroke="#c9a84c" strokeWidth="1.5">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/>
          <polyline points="14,2 14,8 20,8"/>
          <line x1="12" y1="18" x2="12" y2="12"/>
          <line x1="9" y1="15" x2="15" y2="15"/>
        </svg>
      </div>
      <p className="upload-subtitle">Supports TXT, PDF, and DOCX files</p>
      <label className="upload-label" htmlFor="file-input">Select File</label>
      <input id="file-input" type="file" accept=".txt,.pdf,.docx" onChange={handleFileChange} />
      {file && <p className="file-name">Selected: {file.name}</p>}
      <br />
      {loading ? (
        <div className="loading">Analyzing transcript, please wait...</div>
      ) : (
        <button onClick={handleUpload}>Process Transcript</button>
      )}
      {error && <div className="error">{error}</div>}
    </div>
  )
}

export default UploadPage