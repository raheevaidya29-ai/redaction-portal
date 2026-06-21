function AuditLog({ auditLog }) {
  if (!auditLog || auditLog.length === 0) {
    return (
      <div className="audit-log">
        <h2>Audit Log</h2>
        <p>No entities were flagged.</p>
      </div>
    )
  }

  return (
    <div className="audit-log">
      <h2>Audit Log</h2>
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Original</th>
            <th>Replaced With</th>
            <th>Reason</th>
          </tr>
        </thead>
        <tbody>
          {auditLog.map((entry, index) => (
            <tr key={index}>
              <td>{index + 1}</td>
              <td>{entry.original}</td>
              <td><strong>{entry.replacement}</strong></td>
              <td>{entry.reason}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

export default AuditLog