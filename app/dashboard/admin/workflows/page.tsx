export default function WorkflowsPlaceholder() {
    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <h1>Workflows Engine</h1>
                <p className="text-secondary">Automate approvals and background business processes.</p>
            </header>

            <div className="panel" style={{ textAlign: 'center', padding: '64px 24px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>⚙️</div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Coming Soon: Advanced Workflows
                </h2>
                <p className="text-secondary" style={{ maxWidth: '500px', margin: '0 auto', lineHeight: '1.6' }}>
                    We are currently building out the visual Workflow Engine. Once complete, you will be able to map out multi-stage approval processes for Purchase Orders, Expenses, and Payroll directly from this interface.
                </p>
                <button className="btn-primary" style={{ marginTop: '24px' }} disabled>
                    Join the Early Access Waitlist
                </button>
            </div>
        </div>
    );
}
