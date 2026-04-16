export default function IntegrationsPlaceholder() {
    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <h1>Third-Party Integrations</h1>
                <p className="text-secondary">Connect d'Virtue ERP with your favorite banking and SaaS apps.</p>
            </header>

            <div className="panel" style={{ textAlign: 'center', padding: '64px 24px' }}>
                <div style={{ fontSize: '48px', marginBottom: '16px' }}>🔗</div>
                <h2 style={{ fontSize: '20px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
                    Coming Soon: External Integrations
                </h2>
                <p className="text-secondary" style={{ maxWidth: '500px', margin: '0 auto', lineHeight: '1.6' }}>
                    We're preparing robust integrations with external banking APIs, CRM platforms, and e-commerce frontends. Stay tuned for seamless data synchronization across your entire tech stack.
                </p>
                <button className="btn-primary" style={{ marginTop: '24px' }} disabled>
                    Request an Integration
                </button>
            </div>
        </div>
    );
}
