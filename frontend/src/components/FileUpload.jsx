import { useState } from "react"
import axios from "axios"

function FileUpload({ setResult, setLoading, setError }) {
  const [file, setFile] = useState(null)

  const handleFileChange = (e) => {
    setFile(e.target.files[0])
    setError(null)
    setResult(null)
  }

  const handleUpload = async () => {
    if (!file) {
      setError("Please select a file first.")
      return
    }

    const formData = new FormData()
    formData.append("file", file)

    setLoading(true)
    setError(null)

    try {
      const response = await axios.post("http://localhost:8000/process", formData, {
        headers: { "Content-Type": "multipart/form-data" }
      })
      setResult(response.data)
    } catch (err) {
      const msg = err.response?.data?.detail || "Something went wrong. Please try again."
      setError(msg)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="upload-box">
      <div style={{ fontSize: "3rem", marginBottom: "0.5rem" }}>📄</div>
      <p style={{ color: "#a9b4d0", marginBottom: "1rem" }}>
        Supports TXT, PDF, and DOCX files
      </p>
      <label className="upload-label" htmlFor="file-input">
        📂 Choose File
      </label>
      <input
        id="file-input"
        type="file"
        accept=".txt,.pdf,.docx"
        onChange={handleFileChange}
      />
      {file && <p className="file-name">✅ Selected: {file.name}</p>}
      <br />
      <button onClick={handleUpload}>🔍 Upload & Process</button>
    </div>
  )
}

export default FileUpload