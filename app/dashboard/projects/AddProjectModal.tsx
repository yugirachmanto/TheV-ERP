'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import DatePicker from '@/components/DatePicker';
import { createClient } from '@/lib/supabase/client';
import Portal from '@/components/Portal';

interface AddProjectModalProps {
    onRefresh: () => void;
    defaultType: 'internal' | 'client';
}

export default function AddProjectModal({ onRefresh, defaultType }: AddProjectModalProps) {
    const supabase = createClient();
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fetchingProfiles, setFetchingProfiles] = useState(false);
    const [profiles, setProfiles] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: '',
        description: '',
        type: defaultType,
        client_name: '',
        manager: '',
        assigned_user_id: '',
        budget: '0',
        start_date: new Date().toISOString().split('T')[0],
        end_date: '',
        status: 'Planning'
    });

    useEffect(() => {
        if (isOpen) {
            fetchProfiles();
        }
    }, [isOpen]);

    const fetchProfiles = async () => {
        setFetchingProfiles(true);
        try {
            const { data, error } = await supabase
                .from('profiles')
                .select('id, first_name, last_name, role')
                .order('first_name', { ascending: true });
            
            if (error) throw error;
            setProfiles(data || []);
        } catch (err: any) {
            console.error('Failed to fetch profiles:', err);
        } finally {
            setFetchingProfiles(false);
        }
    };

    const resetForm = () => {
        setFormData({
            name: '',
            description: '',
            type: defaultType,
            client_name: '',
            manager: '',
            assigned_user_id: '',
            budget: '0',
            start_date: new Date().toISOString().split('T')[0],
            end_date: '',
            status: 'Planning'
        });
        setError(null);
    };

    const handleOnSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        // Map manager name from selected profile if possible
        const selectedProfile = profiles.find(p => p.id === formData.assigned_user_id);
        const managerName = selectedProfile 
            ? `${selectedProfile.first_name} ${selectedProfile.last_name}` 
            : formData.manager;

        try {
            const res = await fetch('/api/projects', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    manager: managerName
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to create project');
            }

            setSuccess(true);
            onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                resetForm();
                router.refresh();
            }, 1000);

        } catch (err: any) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <>
            <button className="btn-primary" onClick={() => setIsOpen(true)}>
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: '8px' }}>
                    <line x1="12" y1="5" x2="12" y2="19" />
                    <line x1="5" y1="12" x2="19" y2="12" />
                </svg>
                Launch New Project
            </button>

            {isOpen && (
                <Portal>
                    <div className="modal-overlay">
                        <div className="modal-content" style={{ maxWidth: '650px' }}>
                            <div className="modal-header">
                                <h2>Launch New {formData.type === 'internal' ? 'Internal' : 'Client'} Project</h2>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleOnSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert-error" style={{ marginBottom: '16px' }}>{error}</div>}
                                    {success && <div className="alert-success" style={{ marginBottom: '16px' }}>Project launched successfully!</div>}

                                <div className="form-group" style={{ marginBottom: '20px' }}>
                                    <label>Project Name</label>
                                    <input
                                        type="text"
                                        placeholder="e.g. ERP Cloud Migration, Client Q4 Audit..."
                                        required
                                        value={formData.name}
                                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                    />
                                </div>

                                <div className="form-group" style={{ marginBottom: '20px' }}>
                                    <label>Project Description</label>
                                    <textarea
                                        placeholder="Brief outline of project goals and scope..."
                                        style={{
                                            width: '100%',
                                            minHeight: '80px',
                                            padding: '12px',
                                            borderRadius: '8px',
                                            border: '1px solid var(--border-light)',
                                            background: 'var(--bg-surface)',
                                            color: 'var(--text-primary)',
                                            fontSize: '14px',
                                            resize: 'vertical'
                                        }}
                                        value={formData.description}
                                        onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>Project Type</label>
                                        <select
                                            value={formData.type}
                                            onChange={(e) => setFormData({ ...formData, type: e.target.value as 'internal' | 'client' })}
                                        >
                                            <option value="internal">Internal Project</option>
                                            <option value="client">Client Project</option>
                                        </select>
                                    </div>
                                    {formData.type === 'client' ? (
                                        <div className="form-group">
                                            <label>Client Name</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. Acme Corp"
                                                required={formData.type === 'client'}
                                                value={formData.client_name}
                                                onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                                            />
                                        </div>
                                    ) : (
                                        <div className="form-group">
                                            <label>Owning Department</label>
                                            <input
                                                type="text"
                                                placeholder="e.g. IT, Finance, HR"
                                                value={formData.client_name}
                                                onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                                            />
                                        </div>
                                    )}
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>Assign Project Manager</label>
                                        <select
                                            required
                                            value={formData.assigned_user_id}
                                            onChange={(e) => setFormData({ ...formData, assigned_user_id: e.target.value })}
                                            disabled={fetchingProfiles}
                                        >
                                            <option value="">{fetchingProfiles ? 'Loading team...' : 'Select Assignee'}</option>
                                            {profiles.map(p => (
                                                <option key={p.id} value={p.id}>
                                                    {p.first_name} {p.last_name} ({p.role})
                                                </option>
                                            ))}
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Estimated Budget</label>
                                        <input
                                            type="number"
                                            placeholder="0"
                                            min="0"
                                            value={formData.budget}
                                            onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                                    <div className="form-group">
                                        <label>Start Date</label>
                                        <DatePicker
                                            required
                                            value={formData.start_date}
                                            onChange={(date) => setFormData({ ...formData, start_date: date })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Deadline</label>
                                        <DatePicker
                                            required
                                            value={formData.end_date}
                                            onChange={(date) => setFormData({ ...formData, end_date: date })}
                                        />
                                    </div>
                                </div>

                                </div>
                                <div className="modal-footer">
                                    <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)}>Cancel</button>
                                    <button type="submit" className="btn-primary" disabled={loading}>
                                        {loading ? 'Launching project...' : 'Launch Project'}
                                    </button>
                                </div>
                            </form>
                        </div>
                    </div>
                </Portal>
            )}
        </>
    );
}

