'use client';

import { useState, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import DatePicker from '@/components/DatePicker';
import Portal from '@/components/Portal';

interface AddEmployeeModalProps {
    onRefresh: () => void;
    existingDepartments: string[];
}

export default function AddEmployeeModal({ onRefresh, existingDepartments }: AddEmployeeModalProps) {
    const [isOpen, setIsOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);
    const [success, setSuccess] = useState(false);
    const router = useRouter();

    const [formData, setFormData] = useState({
        first_name: '',
        last_name: '',
        email: '',
        department: '',
        job_title: '',
        employment_type: 'Full-Time',
        hire_date: new Date().toISOString().split('T')[0],
        base_salary: '0'
    });

    const resetForm = () => {
        setFormData({
            first_name: '',
            last_name: '',
            email: '',
            department: '',
            job_title: '',
            employment_type: 'Full-Time',
            hire_date: new Date().toISOString().split('T')[0],
            base_salary: '0'
        });
        setError(null);
    };

    const handleOnSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        setError(null);

        try {
            const res = await fetch('/api/hr/employees', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    ...formData,
                    // If user didn't select, default to Unassigned
                    department: formData.department.trim() || 'Unassigned'
                }),
            });

            const data = await res.json();

            if (!res.ok) {
                throw new Error(data.error || 'Failed to onboard employee');
            }

            setSuccess(true);
            onRefresh();
            
            setTimeout(() => {
                setIsOpen(false);
                setSuccess(false);
                resetForm();
                router.refresh();
            }, 1500);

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
                    <path d="M16 21v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2" />
                    <circle cx="9" cy="7" r="4" />
                    <line x1="19" y1="8" x2="19" y2="14" />
                    <line x1="22" y1="11" x2="16" y2="11" />
                </svg>
                Onboard Employee
            </button>

            {isOpen && (
                <Portal>
                    <div className="modal-overlay">
                        <div className="modal-content" style={{ maxWidth: '650px' }}>
                            <div className="modal-header">
                                <h2>Onboard New Employee</h2>
                                <button className="modal-close" onClick={() => { setIsOpen(false); resetForm(); }}>
                                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                                </button>
                            </div>

                            <form onSubmit={handleOnSubmit}>
                                <div className="modal-body">
                                    {error && <div className="alert-error">{error}</div>}
                                    {success && <div className="alert-success">Employee onboarded successfully!</div>}

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>First Name</label>
                                        <input
                                            type="text"
                                            placeholder="Jane"
                                            required
                                            value={formData.first_name}
                                            onChange={(e) => setFormData({ ...formData, first_name: e.target.value })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Last Name</label>
                                        <input
                                            type="text"
                                            placeholder="Doe"
                                            required
                                            value={formData.last_name}
                                            onChange={(e) => setFormData({ ...formData, last_name: e.target.value })}
                                        />
                                    </div>
                                </div>
                                
                                <div className="form-group" style={{ marginBottom: '20px' }}>
                                    <label>Email Address</label>
                                    <input
                                        type="email"
                                        placeholder="jane.doe@company.com"
                                        required
                                        value={formData.email}
                                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                                    />
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px', marginBottom: '20px' }}>
                                    <div className="form-group">
                                        <label>Department (Select or type new)</label>
                                        <input
                                            type="text"
                                            list="department-datalist"
                                            placeholder="e.g. Sales, Engineering..."
                                            required
                                            value={formData.department}
                                            onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                                        />
                                        <datalist id="department-datalist">
                                            {existingDepartments.map(dep => (
                                                <option key={dep} value={dep} />
                                            ))}
                                        </datalist>
                                    </div>
                                    <div className="form-group">
                                        <label>Job Title</label>
                                        <input
                                            type="text"
                                            placeholder="Account Executive"
                                            required
                                            value={formData.job_title}
                                            onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                                        />
                                    </div>
                                </div>

                                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '16px', marginBottom: '24px' }}>
                                    <div className="form-group">
                                        <label>Employment</label>
                                        <select
                                            value={formData.employment_type}
                                            onChange={(e) => setFormData({ ...formData, employment_type: e.target.value })}
                                        >
                                            <option value="Full-Time">Full-Time</option>
                                            <option value="Part-Time">Part-Time</option>
                                            <option value="Contractor">Contractor</option>
                                            <option value="Intern">Intern</option>
                                        </select>
                                    </div>
                                    <div className="form-group">
                                        <label>Hire Date</label>
                                        <DatePicker
                                            required
                                            value={formData.hire_date}
                                            onChange={(date) => setFormData({ ...formData, hire_date: date })}
                                        />
                                    </div>
                                    <div className="form-group">
                                        <label>Base Salary (Yearly)</label>
                                        <input
                                            type="number"
                                            step="1000"
                                            placeholder="0"
                                            min="0"
                                            value={formData.base_salary}
                                            onChange={(e) => setFormData({ ...formData, base_salary: e.target.value })}
                                        />
                                    </div>
                                </div>
                                </div>

                                <div className="modal-footer">
                                    <button type="button" className="btn-secondary" onClick={() => setIsOpen(false)}>Cancel</button>
                                    <button type="submit" className="btn-primary" disabled={loading}>
                                        {loading ? 'Onboarding...' : 'Onboard Employee'}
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
