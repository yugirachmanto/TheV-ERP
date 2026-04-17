'use client';

import { useState, useEffect } from 'react';
import AddProjectModal from './AddProjectModal';
import EditProjectModal from './EditProjectModal';
import { formatDate } from '@/app/lib/settings';
import ProjectDiscussionModal from './ProjectDiscussionModal';
import ProjectTasksModal from './ProjectTasksModal';
import { getSystemSettings, formatCurrency } from '@/app/lib/settings';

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
    status: string;
    crm_lead_id?: string | null;
    tasks?: { id: string; completed: boolean }[];
}

const DEFAULT_COLUMNS = ['Planning', 'Execution', 'Closed'];
const COLUMN_COLORS: Record<string, string> = {
    'Planning': '#f59e0b',
    'Execution': '#6366f1',
    'Closed': '#10b981',
    'On Hold': '#ef4444',
    'Review': '#8b5cf6',
    'Testing': '#ec4899',
    'Backlog': '#6b7280',
};

function getColColor(name: string): string {
    return COLUMN_COLORS[name] || `hsl(${Math.abs(name.split('').reduce((a, c) => a + c.charCodeAt(0), 0)) % 360}, 60%, 55%)`;
}

const STORAGE_KEY = 'erp_kanban_columns';

function loadColumns(): string[] {
    if (typeof window === 'undefined') return DEFAULT_COLUMNS;
    try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
            const parsed = JSON.parse(raw);
            if (Array.isArray(parsed) && parsed.length > 0) return parsed;
        }
    } catch { /* ignore */ }
    return DEFAULT_COLUMNS;
}

function saveColumns(cols: string[]) {
    if (typeof window !== 'undefined') {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cols));
    }
}

export default function ProjectsPage() {
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState<'internal' | 'client'>('internal');
    const [activeProject, setActiveProject] = useState<any>(null);
    const [activeTaskProject, setActiveTaskProject] = useState<any>(null);
    const [systemSettings, setSystemSettings] = useState<any>({ currency_symbol: '$', currency_code: 'USD' });

    // Custom columns
    const [columns, setColumns] = useState<string[]>(DEFAULT_COLUMNS);
    const [showColumnManager, setShowColumnManager] = useState(false);
    const [newColumnName, setNewColumnName] = useState('');

    // Drag state
    const [draggedId, setDraggedId] = useState<string | null>(null);
    const [dragOverCol, setDragOverCol] = useState<string | null>(null);

    useEffect(() => {
        setColumns(loadColumns());
    }, []);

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

    const updateProjectStatus = async (id: string, newStatus: string) => {
        // Optimistic
        setProjects(prev => prev.map(p => p.id === id ? { ...p, status: newStatus } : p));
        try {
            const res = await fetch('/api/projects', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ id, status: newStatus }),
            });
            if (!res.ok) {
                // Revert
                fetchData();
            }
        } catch (error) {
            console.error('Failed to update project status:', error);
            fetchData();
        }
    };

    // Column management
    const addColumn = () => {
        const name = newColumnName.trim();
        if (!name || columns.includes(name)) return;
        const next = [...columns, name];
        setColumns(next);
        saveColumns(next);
        setNewColumnName('');
    };

    const removeColumn = (col: string) => {
        if (columns.length <= 1) return;
        const projectsInCol = projects.filter(p => p.status === col && p.type === activeTab);
        if (projectsInCol.length > 0) {
            alert(`Cannot remove "${col}" — it still has ${projectsInCol.length} project(s). Move them first.`);
            return;
        }
        const next = columns.filter(c => c !== col);
        setColumns(next);
        saveColumns(next);
    };

    const moveColumn = (index: number, dir: -1 | 1) => {
        const newIdx = index + dir;
        if (newIdx < 0 || newIdx >= columns.length) return;
        const next = [...columns];
        [next[index], next[newIdx]] = [next[newIdx], next[index]];
        setColumns(next);
        saveColumns(next);
    };

    const resetColumns = () => {
        setColumns(DEFAULT_COLUMNS);
        saveColumns(DEFAULT_COLUMNS);
    };

    // Drag handlers
    const onDragStart = (e: React.DragEvent, id: string) => {
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('projectId', id);
        setDraggedId(id);
    };
    const onDragOver = (e: React.DragEvent, col: string) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        setDragOverCol(col);
    };
    const onDragLeave = () => setDragOverCol(null);
    const onDrop = (e: React.DragEvent, col: string) => {
        e.preventDefault();
        const id = e.dataTransfer.getData('projectId');
        setDragOverCol(null);
        setDraggedId(null);
        if (id) updateProjectStatus(id, col);
    };
    const onDragEnd = () => { setDraggedId(null); setDragOverCol(null); };

    const filteredProjects = projects.filter(p => p.type === activeTab);

    return (
        <div className="admin-page">
            <header className="dashboard__header">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '12px' }}>
                    <div>
                        <h1>Project Management</h1>
                        <p className="text-secondary">Track internal operations and client deliverables.</p>
                    </div>
                    <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                        <button
                            onClick={() => setShowColumnManager(!showColumnManager)}
                            style={{
                                padding: '9px 16px', borderRadius: '10px', fontWeight: 600, fontSize: '13px',
                                display: 'flex', alignItems: 'center', gap: '6px', cursor: 'pointer',
                                background: showColumnManager ? 'rgba(99,102,241,0.15)' : 'transparent',
                                border: '1px solid var(--border-light)',
                                color: showColumnManager ? 'var(--primary)' : 'var(--text-secondary)',
                                transition: 'all 0.2s'
                            }}
                        >
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 1v6M12 17v6M4.22 4.22l4.24 4.24M15.54 15.54l4.24 4.24M1 12h6M17 12h6M4.22 19.78l4.24-4.24M15.54 8.46l4.24-4.24"/></svg>
                            Manage Columns
                        </button>
                        <AddProjectModal onRefresh={fetchData} defaultType={activeTab} />
                    </div>
                </div>

                {/* Column Manager Panel */}
                {showColumnManager && (
                    <div style={{
                        marginTop: '16px', padding: '18px 20px', borderRadius: '12px',
                        background: 'var(--bg-surface)', border: '1px solid var(--border-light)',
                        animation: 'fadeIn 0.2s ease-out'
                    }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '14px' }}>
                            <div style={{ fontSize: '13px', fontWeight: 700, color: 'var(--text-primary)' }}>🎛️ Customize Kanban Columns</div>
                            <button
                                onClick={resetColumns}
                                style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}
                            >
                                Reset to default
                            </button>
                        </div>

                        <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '14px' }}>
                            {columns.map((col, idx) => (
                                <div key={col} style={{
                                    display: 'flex', alignItems: 'center', gap: '6px',
                                    padding: '6px 12px', borderRadius: '8px',
                                    background: 'var(--bg-root)', border: '1px solid var(--border-light)',
                                    fontSize: '12px', fontWeight: 600, color: 'var(--text-primary)'
                                }}>
                                    <span style={{ width: '8px', height: '8px', borderRadius: '50%', background: getColColor(col), flexShrink: 0 }} />
                                    {col}
                                    <div style={{ display: 'flex', gap: '2px', marginLeft: '4px' }}>
                                        <button onClick={() => moveColumn(idx, -1)} disabled={idx === 0} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '11px', padding: '0 2px', opacity: idx === 0 ? 0.3 : 1 }}>◀</button>
                                        <button onClick={() => moveColumn(idx, 1)} disabled={idx === columns.length - 1} style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-muted)', fontSize: '11px', padding: '0 2px', opacity: idx === columns.length - 1 ? 0.3 : 1 }}>▶</button>
                                        <button onClick={() => removeColumn(col)} title="Remove column" style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#ef4444', fontSize: '13px', padding: '0 2px', fontWeight: 700, lineHeight: 1 }}>×</button>
                                    </div>
                                </div>
                            ))}
                        </div>

                        <div style={{ display: 'flex', gap: '8px' }}>
                            <input
                                type="text"
                                placeholder="New column name…"
                                value={newColumnName}
                                onChange={(e) => setNewColumnName(e.target.value)}
                                onKeyDown={(e) => { if (e.key === 'Enter') addColumn(); }}
                                style={{
                                    flex: 1, padding: '8px 12px', borderRadius: '8px',
                                    border: '1px solid var(--border-light)', background: 'var(--bg-root)',
                                    color: 'var(--text-primary)', fontSize: '13px', fontFamily: 'inherit', outline: 'none',
                                    maxWidth: '220px'
                                }}
                            />
                            <button
                                onClick={addColumn}
                                disabled={!newColumnName.trim()}
                                style={{
                                    padding: '8px 16px', borderRadius: '8px', fontSize: '12px', fontWeight: 700,
                                    background: 'var(--primary)', color: '#fff', border: 'none', cursor: 'pointer',
                                    opacity: newColumnName.trim() ? 1 : 0.5
                                }}
                            >
                                + Add
                            </button>
                        </div>
                    </div>
                )}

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

            {/* Kanban Board */}
            <div className="dashboard__content" style={{ overflowX: 'auto', paddingBottom: '20px' }}>
                <div className="pm-kanban-grid" style={{ '--col-count': columns.length } as React.CSSProperties}>
                    {columns.map(status => {
                        const colProjects = filteredProjects.filter(p => p.status === status);
                        const colColor = getColColor(status);
                        return (
                            <div
                                key={status}
                                className={`pm-kanban-col${dragOverCol === status ? ' drag-over' : ''}`}
                                onDragOver={(e) => onDragOver(e, status)}
                                onDragLeave={onDragLeave}
                                onDrop={(e) => onDrop(e, status)}
                            >
                                {/* Column header */}
                                <div style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    justifyContent: 'space-between',
                                    marginBottom: '14px',
                                    padding: '0 4px'
                                }}>
                                    <h3 style={{ fontSize: '14px', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '8px', margin: 0, color: 'var(--text-primary)' }}>
                                        <span style={{ 
                                            width: '8px', 
                                            height: '8px', 
                                            borderRadius: '50%', 
                                            background: colColor,
                                            flexShrink: 0
                                        }}></span>
                                        {status}
                                    </h3>
                                    <span style={{
                                        fontSize: '11px', fontWeight: 700, color: 'var(--text-muted)',
                                        background: 'var(--bg-root)', padding: '2px 8px', borderRadius: '10px',
                                        border: '1px solid var(--border-light)'
                                    }}>
                                        {colProjects.length}
                                    </span>
                                </div>

                                {/* Drop zone */}
                                <div 
                                    className="pm-kanban-dropzone"
                                    style={{ borderColor: dragOverCol === status ? colColor : 'var(--border-light)' }}
                                >
                                    {loading ? (
                                        <div style={{ textAlign: 'center', padding: '20px', color: 'var(--text-muted)' }}>Loading...</div>
                                    ) : colProjects.length > 0 ? colProjects.map(project => (
                                        <div 
                                            key={project.id}
                                            className={`pm-kanban-card${draggedId === project.id ? ' dragging' : ''}`}
                                            draggable={true}
                                            onDragStart={(e) => onDragStart(e, project.id)}
                                            onDragEnd={onDragEnd}
                                            onClick={() => setActiveTaskProject(project)}
                                            style={{ borderLeftColor: colColor }}
                                        >
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                                                <div style={{ flex: 1, marginRight: '12px' }}>
                                                    <div style={{ fontSize: '14px', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px', lineHeight: 1.3 }}>{project.name}</div>
                                                    {project.crm_lead_id && (
                                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', fontWeight: 700, padding: '2px 8px', borderRadius: '20px', background: 'rgba(16,185,129,0.1)', color: '#10b981', border: '1px solid rgba(16,185,129,0.25)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                                                            ✦ From CRM
                                                        </span>
                                                    )}
                                                 </div>
                                                <div style={{ display: 'flex', gap: '4px' }} onClick={(e) => e.stopPropagation()}>
                                                    <button 
                                                        onClick={(e) => { e.stopPropagation(); setActiveProject(project); }}
                                                        title="Project Discussions"
                                                        className="btn-icon"
                                                        style={{ width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
                                                    >
                                                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                                                    </button>
                                                    <EditProjectModal project={project} onRefresh={fetchData} />
                                                </div>
                                            </div>
                                            <p style={{ fontSize: '12.5px', color: 'var(--text-secondary)', marginBottom: '14px', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden', lineHeight: 1.5 }}>
                                                {project.description || 'No description provided.'}
                                            </p>

                                            {/* Progress */}
                                            {(() => {
                                                const tasks = project.tasks || [];
                                                const total = tasks.length;
                                                const completed = tasks.filter(t => t.completed).length;
                                                const percent = total > 0 ? Math.round((completed / total) * 100) : 0;
                                                return (
                                                    <div style={{ marginBottom: '14px' }}>
                                                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px', fontWeight: 700, marginBottom: '5px' }}>
                                                            <span style={{ color: 'var(--text-secondary)', textTransform: 'uppercase', letterSpacing: '0.02em' }}>
                                                                {total > 0 ? `${completed}/${total} milestones` : 'No Roadmap'}
                                                            </span>
                                                            <span style={{ color: colColor }}>{percent}%</span>
                                                        </div>
                                                        <div style={{ width: '100%', height: '5px', background: 'rgba(255,255,255,0.05)', borderRadius: '3px', overflow: 'hidden' }}>
                                                            <div style={{ width: `${percent}%`, height: '100%', background: colColor, borderRadius: '3px', transition: 'width 0.4s ease' }}></div>
                                                        </div>
                                                    </div>
                                                );
                                            })()}
                                            
                                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '12px' }}>
                                                <div style={{ display: 'flex', alignItems: 'center', gap: '7px' }}>
                                                    <div style={{ width: '22px', height: '22px', borderRadius: '50%', background: colColor, color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800 }}>
                                                        {project.assigned_user?.first_name?.[0] || '?'}
                                                    </div>
                                                    <div>
                                                        <div style={{ color: 'var(--text-primary)', fontWeight: 600, fontSize: '12px', lineHeight: 1.2 }}>{project.assigned_user?.first_name || project.manager || 'Unassigned'}</div>
                                                    </div>
                                                </div>
                                                <div style={{ fontWeight: 800, fontSize: '13px', color: colColor }}>
                                                    {formatCurrency(project.budget, systemSettings.currency_symbol, systemSettings.currency_code)}
                                                </div>
                                            </div>

                                            {project.end_date && (
                                                <div style={{ marginTop: '10px', paddingTop: '10px', borderTop: '1px solid var(--border-light)', fontSize: '11px', color: 'var(--text-muted)', display: 'flex', justifyContent: 'space-between' }}>
                                                    <span>Deadline</span>
                                                    <span style={{ fontWeight: 600 }}>{formatDate(project.end_date)}</span>
                                                </div>
                                            )}
                                        </div>
                                    )) : (
                                        <div className="pm-kanban-empty">
                                            Drop projects here
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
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
        </div>
    );
}
