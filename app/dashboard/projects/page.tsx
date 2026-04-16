'use client';

import { useState, useEffect } from 'react';
import AddProjectModal from './AddProjectModal';
import EditProjectModal from './EditProjectModal';
import { formatDate } from '@/app/lib/settings';
import ProjectDiscussionModal from './ProjectDiscussionModal';
import ProjectTasksModal from './ProjectTasksModal';
import { getSystemSettings, formatCurrency } from '@/app/lib/settings';

type ProjectStatus = 'Planning' | 'Execution' | 'Closed';

interface Project {
    id: string;
    name: string;
    description: string;
    type: 'internal' | 'client';
    client_name: string;
    manager: string;
    assigned_user_id?: string;
    assigned_user?: {
        first_name: string;
        last_name: string;
        role: string;
    };
    budget: number;
    start_date: string;
    end_date: string;
    status: ProjectStatus;
    crm_lead_id?: string | null;
    tasks?: { id: string; completed: boolean }[];
}

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'internal' | 'client'>('internal');
    const [activeProject, setActiveProject] = useState<any>(null);
    const [activeTaskProject, setActiveTaskProject] = useState<any>(null);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [res, sData] = await Promise.all([
                fetch('/api/projects'),
                getSystemSettings()
            ]);
            const data = await res.json();
            setProjects(data);
            setSystemSettings(sData);
        } catch (error) {
            console.error('Failed to fetch projects:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const updateProjectStatus = async (id: string, newStatus: ProjectStatus) => {
        try {
            const res = await fetch('/api/projects', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus }),
            });
            if (res.ok) {
                setProjects(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
            }
        } catch (error) {
            console.error('Failed to update project status:', error);
        }
    };

    const filteredProjects = projects.filter(p => p.type === activeTab);

    const columns: ProjectStatus[] = ['Planning', 'Execution', 'Closed'];

    const getStatusColor = (status: ProjectStatus) => {
        switch (status) {
            case 'Planning': return 'var(--warning)';
            case 'Execution': return 'var(--primary)';
            case 'Closed': return 'var(--success)';
            default: return 'var(--text-secondary)';
        }
    };

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                    <div>
                        <h1>Project Management</h1>
                        <p className="text-secondary">Track internal operations and client deliverables.</p>
                    </div>
                    <AddProjectModal onRefresh={fetchData} defaultType={activeTab} />
                </div>

                <div style={{ display: 'flex', gap: '24px', marginTop: '28px', borderBottom: '1px solid var(--border-light)' }}>
                    <button 
                        style={{
                            padding: '12px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'internal' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'internal' ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: activeTab === 'internal' ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '14.5px',
                            transition: 'all 0.2s'
                        }}
                        onClick={() => setActiveTab('internal')}
                    >
                        Internal Operations
                    </button>
                    <button 
                        style={{
                            padding: '12px 0',
                            background: 'none',
                            border: 'none',
                            borderBottom: activeTab === 'client' ? '2px solid var(--primary)' : '2px solid transparent',
                            color: activeTab === 'client' ? 'var(--primary)' : 'var(--text-secondary)',
                            fontWeight: activeTab === 'client' ? 600 : 500,
                            cursor: 'pointer',
                            fontSize: '14.5px',
                            transition: 'all 0.2s'
                        }}
                        onClick={() => setActiveTab('client')}
                    >
                        Client Projects
                    </button>
                </div>
            </header>

            <div className="dashboard__content" style={{ overflowX: 'auto', paddingBottom: '20px' }}>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '24px', minWidth: '900px' }}>
                    {columns.map(status => (
                        <div key={status} className="kanban-column">
                            <div style={{ 
                                display: 'flex', 
                                alignItems: 'center', 
                                justifyContent: 'space-between',
                                marginBottom: '16px',
                                padding: '0 8px'
                            }}>
                                <h3 style={{ fontSize: '15px', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '8px' }}>
                                    <span style={{ 
                                        width: '8px', 
                                        height: '8px', 
                                        borderRadius: '50%', 
                                        background: getStatusColor(status) 
                                    }}></span>
                                    {status}
                                </h3>
                                <span className="badge badge-outline" style={{ opacity: 0.7 }}>
                                    {filteredProjects.filter(p => p.status === status).length}
                                </span>
                            </div>

                            <div 
                                style={{ 
                                    background: 'rgba(255, 255, 255, 0.02)', 
                                    borderRadius: '12px', 
                                    padding: '12px',
                                    minHeight: '500px',
                                    border: '1px solid var(--border-light)',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    gap: '12px'
                                }}
                                onDragOver={(e) => e.preventDefault()}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    const projectId = e.dataTransfer.getData('projectId');
                                    if (projectId) updateProjectStatus(projectId, status);
                                }}
                            >
                                {loading ? (
                                    <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Loading...</div>
                                ) : filteredProjects.filter(p => p.status === status).map(project => (
                                    <div 
                                        key={project.id}
                                        className="panel animate-fade-in"
                                        draggable={true}
                                        onDragStart={(e) => e.dataTransfer.setData('projectId', project.id)}
                                        onClick={() => setActiveTaskProject(project)}
                                        style={{ 
                                            padding: '20px', 
                                            marginBottom: '0', 
                                            cursor: 'pointer',
                                            borderLeft: `4px solid ${getStatusColor(status)}`,
                                            position: 'relative',
                                            transition: 'transform 0.2s, box-shadow 0.2s'
                                        }}
                                    >
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                            <div style={{ flex: 1, marginRight: '12px' }}>
                                                <div style={{ fontSize: '15px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>{project.name}</div>
                                                {project.crm_lead_id && (
                                                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                                        ✦ From CRM
                                                    </span>
                                                )}
                                             </div>
                                            <div style={{ display: 'flex', gap: '6px' }} onClick={(e) => e.stopPropagation()}>
                                                <button 
                                                    onClick={(e) => { e.stopPropagation(); setActiveProject(project); }}
                                                    title="Project Hub"
                                                    className="btn-icon"
                                                >
                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                                                </button>
                                                <EditProjectModal project={project} onRefresh={fetchData} />
                                            </div>
                                        </div>
                                        <p style={{ fontSize: '13px', color: 'var(--text-secondary)', marginBottom: '16px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                                            {project.description || 'No strategic description provided.'}
                                        </p>

                                        {/* Progress Section */}
                                        {(() => {
                                            const tasks = project.tasks || [];
                                            const total = tasks.length;
                                            const completed = tasks.filter(t => t.completed).length;
                                            const percent = total > 0 ? Math.round((completed / total) * 100) : 0;

                                            return (
                                                <div style={{ marginBottom: '20px' }}>
                                                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: 700, marginBottom: '6px' }}>
                                                        <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                                                            {total > 0 
                                                                ? `${completed} of ${total} milestones`
                                                                : 'No Roadmap Defined'}
                                                        </span>
                                                        <span style={{ color: 'var(--primary)' }}>
                                                            {percent}%
                                                        </span>
                                                    </div>
                                                    <div style={{ width: '100%', height: '6px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                                                        <div style={{ 
                                                            width: `${percent}%`, 
                                                            height: '100%', 
                                                            background: 'linear-gradient(90deg, var(--primary), #818cf8)',
                                                            borderRadius: '3px',
                                                            transition: 'width 0.4s ease'
                                                        }}></div>
                                                    </div>
                                                </div>
                                            );
                                        })()}
                                        
                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                                                <div style={{ width: '24px', height: '24px', borderRadius: '50%', background: 'var(--primary)', color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800 }}>
                                                    {project.assigned_user?.first_name?.[0] || '?'}
                                                </div>
                                                <div style={{ display: 'flex', flexDirection: 'column' }}>
                                                    <span style={{ color: 'var(--text-primary)', fontWeight: 600 }}>{project.assigned_user?.first_name || project.manager || 'Unassigned'}</span>
                                                    <span style={{ fontSize: '10px', opacity: 0.6 }}>{project.assigned_user?.role || 'Stakeholder'}</span>
                                                </div>
                                            </div>
                                            <div style={{ color: 'var(--text-muted)', textAlign: 'right' }}>
                                                <div style={{ fontSize: '10px', textTransform: 'uppercase', fontWeight: 700, opacity: 0.5 }}>Deadline</div>
                                                <div style={{ fontWeight: 600, color: 'var(--text-secondary)' }}>{formatDate(project.end_date)}</div>
                                            </div>
                                        </div>

                                        <div style={{ 
                                            marginTop: '16px', 
                                            paddingTop: '16px', 
                                            borderTop: '1px solid var(--border-light)',
                                            display: 'flex',
                                            justifyContent: 'space-between',
                                            alignItems: 'center'
                                        }}>
                                            <div style={{ fontWeight: 800, fontSize: '14px', color: 'var(--primary)' }}>
                                                {formatCurrency(project.budget, systemSettings.currency_symbol, systemSettings.currency_code)}
                                            </div>
                                            <div className="badge badge-outline" style={{ fontSize: '10px', padding: '2px 8px' }}>
                                                {project.type.toUpperCase()}
                                            </div>
                                        </div>
                                    </div>
                                ))}
                                {!loading && filteredProjects.filter(p => p.status === status).length === 0 && (
                                    <div style={{ 
                                        textAlign: 'center', 
                                        padding: '40px 20px', 
                                        border: '1px dashed var(--border-light)', 
                                        borderRadius: '8px',
                                        color: 'var(--text-muted)',
                                        fontSize: '13px'
                                    }}>
                                        No projects in {status.toLowerCase()}
                                    </div>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {activeProject && (
                <ProjectDiscussionModal 
                    project={activeProject} 
                    onClose={() => setActiveProject(null)} 
                />
            )}

            {activeTaskProject && (
                <ProjectTasksModal
                    project={activeTaskProject}
                    isOpen={!!activeTaskProject}
                    onClose={() => setActiveTaskProject(null)}
                />
            )}

            <style jsx>{`
                .chat-trigger-btn {
                    transition: all 0.2s ease;
                }
                .chat-trigger-btn:hover {
                    background: var(--primary) !important;
                    color: white !important;
                    transform: translateY(-2px);
                    box-shadow: 0 4px 12px rgba(99, 102, 241, 0.3);
                }
                .chat-trigger-btn:active {
                    transform: translateY(0);
                }
            `}</style>
        </div>
    );
}
