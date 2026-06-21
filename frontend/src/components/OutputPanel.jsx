function OutputPanel({ result }) {
  return (
    <div className="output-panel">
      <h2>Redacted Transcript</h2>
      <pre>{result.redacted_text}</pre>

      <h2 style={{ marginTop: "1.5rem" }}>Summary</h2>
      <p className="summary-text">{result.summary}</p>

      <h2 style={{ marginTop: "1.5rem" }}>Key Points</h2>
      <ul>
        {result.key_points.map((point, index) => (
          <li key={index}>{point}</li>
        ))}
      </ul>
    </div>
  )
}

export default OutputPanel