'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import DatePicker from '@/components/DatePicker';
import Portal from '@/components/Portal';

interface Project {
    id: string;
    name: string;
    description: string;
    type: 'internal' | 'client';
    client_name: string;
    manager: string;
    assigned_user_id?: string;
    budget: number;
    start_date: string;
    end_date: string;
    status: string;
}

interface EditProjectModalProps {
    project: Project;
    onRefresh: () => void;
}

export default function EditProjectModal({ project, onRefresh }: EditProjectModalProps) {
    const supabase = createClient();
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [fetchingProfiles, setFetchingProfiles] = useState(false);
    const [profiles, setProfiles] = useState<any[]>([]);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const [formData, setFormData] = useState({
        name: project.name,
        description: project.description,
        client_name: project.client_name,
        manager: project.manager,
        assigned_user_id: project.assigned_user_id || '',
        budget: project.budget.toString(),
        start_date: project.start_date,
        end_date: project.end_date || '',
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
            name: project.name,
            description: project.description,
            client_name: project.client_name,
            manager: project.manager,
            assigned_user_id: project.assigned_user_id || '',
            budget: project.budget.toString(),
            start_date: project.start_date,
            end_date: project.end_date || '',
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
                method: 'PUT',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: project.id,
                    ...formData,
                    manager: managerName,
                    budget: Number(formData.budget)
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to update project');
            }

            setSuccess(true);
            onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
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
            <button 
                className="btn-icon" 
                onClick={(e) => { e.stopPropagation(); setIsOpen(true); }}
                title="Edit Project"
            >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7" />
                    <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z" />
                </svg>
            </button>

            {isOpen && (
                <Portal>
                    <div className="modal-overlay" onClick={(e) => { e.stopPropagation(); setIsOpen(false); resetForm(); }}>
                        <div className="modal-content" style={{ maxWidth: '650px', maxHeight: '90vh', display: 'flex', flexDirection: 'column' }} onClick={e => e.stopPropagation()}>
                            <div className="modal-header">
                                <h2>Edit Project Details</h2>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleOnSubmit} style={{ display: 'flex', flexDirection: 'column', flex: 1, overflow: 'hidden' }}>
                                <div className="modal-body" style={{ overflowY: 'auto', flex: 1 }}>
                                    {error && <div className="alert-error" style={{ marginBottom: '16px' }}>{error}</div>}
                                    {success && <div className="alert-success" style={{ marginBottom: '16px' }}>Project updated!</div>}

                                    <div className="form-group" style={{ marginBottom: '20px' }}>
                                        <label>Project Name</label>
                                        <input
                                            type="text"
                                            required
                                            value={formData.name}
                                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                                        />
                                    </div>

                                    <div className="form-group" style={{ marginBottom: '20px' }}>
                                        <label>Project Description</label>
                                        <textarea
                                            style={{
                                                width: '100%',
                                                minHeight: '80px',
                                                padding: '12px',
                                                borderRadius: '8px',
                                                border: '1px solid var(--border-light)',
                                                background: 'var(--bg-surface)',
                                                color: 'var(--text-primary)',
                                                fontSize: '14px',
                                                resize: 'vertical',
                                                fontFamily: 'inherit'
                                            }}
                                            value={formData.description}
                                            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                        />
                                    </div>

                                    <div className="form-group" style={{ marginBottom: '20px' }}>
                                        <label>{project.type === 'client' ? 'Client Name' : 'Owning Department'}</label>
                                        <input
                                            type="text"
                                            required={project.type === 'client'}
                                            value={formData.client_name}
                                            onChange={(e) => setFormData({ ...formData, client_name: e.target.value })}
                                        />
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
                                                min="0"
                                                value={formData.budget}
                                                onChange={(e) => setFormData({ ...formData, budget: e.target.value })}
                                            />
                                        </div>
                                    </div>

                                    <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '8px' }}>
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
                                                value={formData.end_date}
                                                onChange={(date) => setFormData({ ...formData, end_date: date })}
                                            />
                                        </div>
                                    </div>
                                </div>

                                <div className="modal-footer">
                                    <button type="button" className="btn-secondary" onClick={() => { setIsOpen(false); resetForm(); }}>Cancel</button>
                                    <button type="submit" className="btn-primary" disabled={loading}>
                                        {loading ? 'Saving updates...' : 'Save Changes'}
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

