'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SettingsPage() {
    const [settings, setSettings] = useState<any>({
        currency_symbol: 'Rp',
        currency_code: 'IDR',
        tax_rate_ppn: '11',
        company_name: "d'Virtue ERP",
        company_npwp: '',
        company_website: '',
        company_address: '',
        social_links: {
            linkedin: '',
            twitter: '',
            facebook: ''
        },
        timezone: 'WIB'
    });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState<string | null>(null);
    const router = useRouter();

    const fetchSettings = async () => {
        try {
            const res = await fetch('/api/admin/settings');
            const data = await res.json();
            if (res.ok) setSettings(data);
        } catch (error) {
            console.error('Failed to load settings:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchSettings();
    }, []);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setSaving(true);
        setMessage(null);

        try {
            const res = await fetch('/api/admin/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ settings }),
            });

            if (res.ok) {
                setMessage('Settings updated successfully! Refreshing pages...');
                setTimeout(() => {
                    router.refresh();
                    setMessage(null);
                }, 2000);
            } else {
                setMessage('Error: Failed to save settings.');
            }
        } catch (error) {
            setMessage('Error: Internal connection failure.');
        } finally {
            setSaving(false);
        }
    };

    if (loading) return <div className="admin-page"><p>Loading system configuration...</p></div>;

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div>
                    <h1>System Settings</h1>
                    <p className="text-secondary">Global configurations for currency, localization, and branding.</p>
                </div>
            </header>

            <div className="dashboard__content">
                <div className="panel" style={{ maxWidth: '900px' }}>
                    <form onSubmit={handleSave}>
                        {/* Company Profile Section */}
                        <div className="settings-section">
                            <h2 className="section-title">Company Profile</h2>
                            <div className="settings-grid">
                                <div className="form-group span-2">
                                    <label>Legal Company Name</label>
                                    <input 
                                        type="text" 
                                        value={settings.company_name} 
                                        onChange={(e) => setSettings({...settings, company_name: e.target.value})} 
                                        placeholder="e.g. PT. d'Virtue Global Solusi"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>NPWP (Indonesian Tax ID)</label>
                                    <input 
                                        type="text" 
                                        value={settings.company_npwp} 
                                        onChange={(e) => setSettings({...settings, company_npwp: e.target.value})} 
                                        placeholder="00.000.000.0-000.000"
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Official Website</label>
                                    <input 
                                        type="url" 
                                        value={settings.company_website} 
                                        onChange={(e) => setSettings({...settings, company_website: e.target.value})} 
                                        placeholder="https://dvirtue.co.id"
                                    />
                                </div>
                                <div className="form-group span-2">
                                    <label>Operating Address</label>
                                    <textarea 
                                        value={settings.company_address} 
                                        onChange={(e) => setSettings({...settings, company_address: e.target.value})} 
                                        style={{ height: '80px', width: '100%', padding: '12px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Social Links Section */}
                        <div className="settings-section" style={{ marginTop: '32px' }}>
                            <h2 className="section-title">Social Presence</h2>
                            <div className="settings-grid">
                                <div className="form-group">
                                    <label>LinkedIn URL</label>
                                    <input 
                                        type="text" 
                                        value={settings.social_links?.linkedin || ''} 
                                        onChange={(e) => setSettings({...settings, social_links: {...settings.social_links, linkedin: e.target.value}})} 
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Twitter / X</label>
                                    <input 
                                        type="text" 
                                        value={settings.social_links?.twitter || ''} 
                                        onChange={(e) => setSettings({...settings, social_links: {...settings.social_links, twitter: e.target.value}})} 
                                    />
                                </div>
                            </div>
                        </div>

                        {/* Finance & Localization Section */}
                        <div className="settings-section" style={{ marginTop: '32px' }}>
                            <h2 className="section-title">Finance & Localization</h2>
                            <div className="settings-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
                                <div className="form-group">
                                    <label>Symbol</label>
                                    <input 
                                        type="text" 
                                        value={settings.currency_symbol}
                                        onChange={(e) => setSettings({...settings, currency_symbol: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Code</label>
                                    <input 
                                        type="text" 
                                        value={settings.currency_code}
                                        onChange={(e) => setSettings({...settings, currency_code: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>PPN (%)</label>
                                    <input 
                                        type="number" 
                                        value={settings.tax_rate_ppn}
                                        onChange={(e) => setSettings({...settings, tax_rate_ppn: e.target.value})}
                                    />
                                </div>
                                <div className="form-group">
                                    <label>Timezone</label>
                                    <select 
                                        value={settings.timezone}
                                        onChange={(e) => setSettings({...settings, timezone: e.target.value})}
                                        style={{ width: '100%', padding: '10px', borderRadius: '8px', border: '1px solid var(--border-light)', background: 'var(--bg-surface)', color: 'var(--text-primary)' }}
                                    >
                                        <option value="WIB">WIB (GMT+7)</option>
                                        <option value="WITA">WITA (GMT+8)</option>
                                        <option value="WIT">WIT (GMT+9)</option>
                                        <option value="UTC">UTC</option>
                                    </select>
                                </div>
                            </div>
                        </div>

                        {message && (
                            <div className={`alert ${message.includes('Error') ? 'alert-danger' : 'alert-success'}`} style={{ marginTop: '24px', padding: '15px', borderRadius: '8px' }}>
                                {message}
                            </div>
                        )}

                        <div className="panel__footer" style={{ borderTop: '1px solid var(--border-light)', marginTop: '32px', paddingTop: '20px', display: 'flex', justifyContent: 'flex-end' }}>
                            <button type="submit" className="btn btn-primary" disabled={saving} style={{ padding: '12px 32px', borderRadius: '12px', fontWeight: 600 }}>
                                {saving ? 'Applying Configuration...' : 'Save All Settings'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>

            <style jsx>{`
                .section-subtitle {
                    font-size: 13px;
                    text-transform: uppercase;
                    letter-spacing: 0.1em;
                    color: var(--primary);
                    margin-bottom: 16px;
                    border-bottom: 2px solid var(--primary-light);
                    display: inline-block;
                    padding-bottom: 4px;
                }
                .helper-text {
                    font-size: 12px;
                    color: var(--text-secondary);
                    margin-top: 4px;
                    display: block;
                }
                input, select {
                    width: 100%;
                    padding: 10px 14px;
                    border-radius: 8px;
                    border: 1px solid var(--border-light);
                    background: var(--bg-surface);
                    color: var(--text-primary);
                    outline: none;
                }
            `}</style>
        </div>
    );
}
