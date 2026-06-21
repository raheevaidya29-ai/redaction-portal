import { BrowserRouter, Routes, Route, Link } from "react-router-dom"
import UploadPage from "./pages/UploadPage"
import ResultsPage from "./pages/ResultsPage"
import HistoryPage from "./pages/HistoryPage"
import "./App.css"

function App() {
  return (
    <BrowserRouter>
      <div className="app">
        <header>
          <div></div>
          <div className="header-center">
            <h1>Transcript Redaction Portal</h1>
            <p>Secure. Smart. Redacted — in seconds.</p>
          </div>
          <Link to="/history" className="history-link">History</Link>
        </header>
        <Routes>
          <Route path="/" element={
            <div className="upload-wrapper">
              <UploadPage />
            </div>
          } />
          <Route path="/results" element={<ResultsPage />} />
          <Route path="/history" element={<HistoryPage />} />
        </Routes>
      </div>
    </BrowserRouter>
  )
}

export default App