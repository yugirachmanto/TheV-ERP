"use client";

import { useState, useEffect, useMemo } from 'react';
import AddEmployeeModal from './AddEmployeeModal';
import EmployeeProfileModal from './EmployeeProfileModal';
import { getSystemSettings, formatCurrency, formatDate } from '@/app/lib/settings';

export default function EmployeeMasterPage() {
    const [employees, setEmployees] = useState<any[]>([]);
    const [attendances, setAttendances] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });
    const [activeTab, setActiveTab] = useState<'employees' | 'payroll' | 'time'>('employees');
    const [activeEmployee, setActiveEmployee] = useState<any>(null);

    const fetchAllData = async () => {
        setLoading(true);
        try {
            const [empRes, attRes, sData] = await Promise.all([
                fetch('/api/hr/employees'),
                fetch('/api/hr/attendance'),
                getSystemSettings()
            ]);
            if (empRes.ok) {
                const eData = await empRes.json();
                if (Array.isArray(eData)) setEmployees(eData);
            }
            if (attRes.ok) {
                const aData = await attRes.json();
                if (Array.isArray(aData)) setAttendances(aData);
            }
            setSystemSettings(sData);
        } catch (error) {
            console.error('Failed to fetch HR data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchAllData();
    }, []);

    const handleRefresh = () => {
        fetchAllData();
    };

    const handleClockAction = async (employeeId: string, action: 'clock_in' | 'clock_out') => {
        try {
            const res = await fetch('/api/hr/attendance', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ employee_id: employeeId, action })
            });
            if (res.ok) {
                handleRefresh();
            } else {
                const data = await res.json();
                alert(data.error || 'Failed to update attendance');
            }
        } catch (e) {
            console.error(e);
        }
    };

    // Calculate dynamic departments list for the Add Modal
    const existingDepartments = useMemo(() => {
        const deps = new Set(employees.map(e => e.department).filter(Boolean));
        return Array.from(deps) as string[];
    }, [employees]);

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Human Capital Management</h1>
                        <p className="text-secondary">Manage employees, track timesheets, and run payroll.</p>
                    </div>
                    {activeTab === 'employees' && (
                        <AddEmployeeModal onRefresh={handleRefresh} existingDepartments={existingDepartments} />
                    )}
                </div>

                {/* Sub-Navigation Tabs */}
                <div style={{ display: 'flex', gap: '24px', marginTop: '28px', borderBottom: '1px solid var(--border-light)' }}>
                    <button 
                        style={{
                            padding: '12px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'employees' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'employees' ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: activeTab === 'employees' ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '14.5px',
                            transition: 'all 0.2s'
                        }}
                        onClick={() => setActiveTab('employees')}
                    >
                        Employee Master
                    </button>
                    <button 
                        style={{
                            padding: '12px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'payroll' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'payroll' ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: activeTab === 'payroll' ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '14.5px',
                            transition: 'all 0.2s'
                        }}
                        onClick={() => setActiveTab('payroll')}
                    >
                        Payroll
                    </button>
                    <button 
                        style={{
                            padding: '12px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'time' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'time' ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: activeTab === 'time' ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '14.5px',
                            transition: 'all 0.2s'
                        }}
                        onClick={() => setActiveTab('time')}
                    >
                        Time & Attendance
                    </button>
                </div>
            </header>

            <div className="dashboard__content">
                {activeTab === 'employees' && (
                    <div className="panel animate-fade-in">
                        <div className="panel__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 className="panel__title" style={{ margin: 0 }}>Company Directory</h2>
                            <div className="table-actions">
                                <input 
                                    type="text" 
                                    placeholder="Search by name or department..." 
                                    className="search-input"
                                    style={{
                                        padding: '8px 12px',
                                        borderRadius: '6px',
                                        border: '1px solid var(--border-light)',
                                        background: 'var(--bg-surface)',
                                        color: 'var(--text-primary)',
                                        fontSize: '14px',
                                        minWidth: '240px'
                                    }}
                                />
                            </div>
                        </div>

                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>EMP No.</th>
                                        <th>Employee Details</th>
                                        <th>Department</th>
                                        <th>Job Title</th>
                                        <th>Type</th>
                                        <th>Hire Date</th>
                                        <th>Status</th>
                                        <th className="text-right">Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan={8} className="text-center py-8">Loading directory...</td>
                                        </tr>
                                    ) : employees && employees.length > 0 ? (
                                        employees.map((emp) => (
                                            <tr 
                                                key={emp.id} 
                                                onClick={() => setActiveEmployee(emp)}
                                                style={{ cursor: 'pointer' }}
                                                className="hover:bg-opacity-10"
                                            >
                                                <td>
                                                    <span className="badge badge-outline" style={{ fontWeight: 600 }}>{emp.employee_number}</span>
                                                </td>
                                                <td>
                                                    <div className="user-info">
                                                        <div className="user-avatar" style={{ background: 'var(--primary-light)', color: 'var(--primary)', borderRadius: '6px' }}>
                                                            {emp.first_name.charAt(0)}{emp.last_name.charAt(0)}
                                                        </div>
                                                        <div>
                                                            <div className="user-name">{emp.first_name} {emp.last_name}</div>
                                                            <div className="user-id">{emp.email || 'No email provided'}</div>
                                                        </div>
                                                    </div>
                                                </td>
                                                <td>
                                                    <span className="badge" style={{ background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)' }}>
                                                        {emp.department}
                                                    </span>
                                                </td>
                                                <td>{emp.job_title}</td>
                                                <td>{emp.employment_type}</td>
                                                <td>{formatDate(emp.hire_date)}</td>
                                                <td>
                                                    <span className={`status-pill ${emp.status === 'active' ? 'status-active' : 'status-inactive'}`}>
                                                        <span className="status-dot"></span>
                                                        {emp.status.charAt(0).toUpperCase() + emp.status.slice(1)}
                                                    </span>
                                                </td>
                                                <td className="text-right">
                                                    <button className="btn-icon" title="View Profile">
                                                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                                                            <circle cx="12" cy="12" r="10" /><line x1="12" y1="16" x2="12" y2="12" /><line x1="12" y1="8" x2="12.01" y2="8" />
                                                        </svg>
                                                    </button>
                                                </td>
                                            </tr>
                                        ))
                                    ) : (
                                        <tr>
                                            <td colSpan={8} className="text-center py-8">
                                                <div className="text-secondary">No employees found. Onboard your first employee to populate the directory.</div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {activeTab === 'payroll' && (
                    <div className="panel animate-fade-in" style={{ padding: '60px 20px', textAlign: 'center' }}>
                        <div style={{ color: 'var(--primary)', marginBottom: '16px' }}>
                            <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" style={{ margin: '0 auto' }}>
                                <line x1="12" y1="1" x2="12" y2="23" />
                                <path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6" />
                            </svg>
                        </div>
                        <h3>Payroll Runs</h3>
                        <p className="text-secondary" style={{ maxWidth: '400px', margin: '8px auto 24px' }}>
                            Generate payslips, calculate wages based on timesheets, and handle tax deductions directly from the employee master data.
                        </p>
                        <button className="btn-primary">Run Payroll</button>
                    </div>
                )}

                {activeTab === 'time' && (
                    <div className="panel animate-fade-in">
                        <div className="panel__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
                            <h2 className="panel__title" style={{ margin: 0 }}>Daily Attendance Roster</h2>
                            <div style={{ fontSize: '14px', fontWeight: 600, color: 'var(--text-secondary)' }}>
                                Date: {formatDate(new Date())}
                            </div>
                        </div>

                        <div className="table-responsive">
                            <table className="data-table">
                                <thead>
                                    <tr>
                                        <th>Employee</th>
                                        <th>Department</th>
                                        <th>Status</th>
                                        <th>Clock In</th>
                                        <th>Clock Out</th>
                                        <th>Total Hrs</th>
                                        <th className="text-right">Manual Edit (ESS Simulator)</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {loading ? (
                                        <tr>
                                            <td colSpan={7} className="text-center py-8">Loading attendance roster...</td>
                                        </tr>
                                    ) : employees && employees.length > 0 ? (
                                        employees.map((emp) => {
                                            const todayAtt = attendances.find(a => a.employee_id === emp.id && a.shift_date === new Date().toISOString().split('T')[0]);
                                            
                                            return (
                                                <tr key={emp.id}>
                                                    <td>
                                                        <div style={{ fontWeight: 600 }}>{emp.first_name} {emp.last_name}</div>
                                                        <div style={{ fontSize: '11px', color: 'var(--text-muted)' }}>{emp.employee_number}</div>
                                                    </td>
                                                    <td>{emp.department}</td>
                                                    <td>
                                                        {todayAtt?.status === 'Present' ? (
                                                            <span className="badge" style={{ background: 'rgba(16, 185, 129, 0.1)', color: 'var(--success)' }}>
                                                                Present
                                                            </span>
                                                        ) : (
                                                            <span className="badge" style={{ background: 'rgba(239, 68, 68, 0.1)', color: 'var(--danger)' }}>
                                                                Absent
                                                            </span>
                                                        )}
                                                    </td>
                                                    <td style={{ fontWeight: 500, color: todayAtt?.clock_in_time ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                                                        {todayAtt?.clock_in_time || '--:--'}
                                                    </td>
                                                    <td style={{ fontWeight: 500, color: todayAtt?.clock_out_time ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                                                        {todayAtt?.clock_out_time || '--:--'}
                                                    </td>
                                                    <td>{todayAtt?.total_hours ? `${todayAtt.total_hours} hr` : '-'}</td>
                                                    <td className="text-right">
                                                        <div style={{ display: 'flex', gap: '8px', justifyContent: 'flex-end' }}>
                                                            <button 
                                                                onClick={() => handleClockAction(emp.id, 'clock_in')}
                                                                disabled={!!todayAtt?.clock_in_time}
                                                                style={{
                                                                    padding: '6px 12px',
                                                                    fontSize: '12px',
                                                                    fontWeight: 600,
                                                                    borderRadius: '4px',
                                                                    border: '1px solid var(--border-light)',
                                                                    background: todayAtt?.clock_in_time ? 'transparent' : 'rgba(16, 185, 129, 0.05)',
                                                                    color: todayAtt?.clock_in_time ? 'var(--text-muted)' : 'var(--success)',
                                                                    cursor: todayAtt?.clock_in_time ? 'not-allowed' : 'pointer'
                                                                }}
                                                            >
                                                                Clock In
                                                            </button>
                                                            <button 
                                                                onClick={() => handleClockAction(emp.id, 'clock_out')}
                                                                disabled={!todayAtt?.clock_in_time || !!todayAtt?.clock_out_time}
                                                                style={{
                                                                    padding: '6px 12px',
                                                                    fontSize: '12px',
                                                                    fontWeight: 600,
                                                                    borderRadius: '4px',
                                                                    border: '1px solid var(--border-light)',
                                                                    background: (!todayAtt?.clock_in_time || todayAtt?.clock_out_time) ? 'transparent' : 'rgba(245, 158, 11, 0.05)',
                                                                    color: (!todayAtt?.clock_in_time || todayAtt?.clock_out_time) ? 'var(--text-muted)' : 'var(--warning)',
                                                                    cursor: (!todayAtt?.clock_in_time || todayAtt?.clock_out_time) ? 'not-allowed' : 'pointer'
                                                                }}
                                                            >
                                                                Clock Out
                                                            </button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            );
                                        })
                                    ) : (
                                        <tr>
                                            <td colSpan={7} className="text-center py-8">
                                                <div className="text-secondary">No employees onboarded yet.</div>
                                            </td>
                                        </tr>
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

            </div>

            {activeEmployee && (
                <EmployeeProfileModal 
                    employee={activeEmployee} 
                    systemSettings={systemSettings}
                    onClose={() => setActiveEmployee(null)} 
                />
            )}
        </div>
    );
}
