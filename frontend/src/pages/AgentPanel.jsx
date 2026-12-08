function AgentPanel() {
  return (
    <main className="page-container">
      <section className="page-heading">
        <div>
          <span className="eyebrow">OPERATIONS</span>
          <h1>Agent Panel</h1>
          <p>Manage parcel progress and keep deliveries moving.</p>
        </div>
      </section>
      <section className="panel agent-placeholder">
        <div className="step-number">↗</div>
        <div>
          <h2>Status updates</h2>
          <p className="muted-copy">Parcel status management will be available here.</p>
        </div>
      </section>
    </main>
  )
}

export default AgentPanel
