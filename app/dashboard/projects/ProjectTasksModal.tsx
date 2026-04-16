'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Task {
    id: string;
    project_id: string;
    title: string;
    description: string;
    completed: boolean;
    assigned_user_id: string | null;
    priority: string;
    due_date: string | null;
    assigned_user?: {
        first_name: string;
        last_name: string;
        role: string;
    };
}

interface Project {
    id: string;
    name: string;
    status: string;
}

interface ProjectTasksModalProps {
    project: Project;
    isOpen: boolean;
    onClose: () => void;
}

export default function ProjectTasksModal({ project, isOpen, onClose }: ProjectTasksModalProps) {
    const supabase = createClient();
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [addingTask, setAddingTask] = useState(false);
    const [newTaskTitle, setNewTaskTitle] = useState('');
    const [profiles, setProfiles] = useState<any[]>([]);
    const modalRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen && project.id) {
            fetchTasks();
            fetchProfiles();
        }
    }, [isOpen, project.id]);

    const fetchTasks = async () => {
        setLoading(true);
        try {
            const res = await fetch(`/api/projects/tasks?project_id=${project.id}`);
            const data = await res.json();
            if (Array.isArray(data)) {
                setTasks(data);
            }
        } catch (error) {
            console.error('Failed to fetch tasks:', error);
        } finally {
            setLoading(false);
        }
    };

    const fetchProfiles = async () => {
        try {
            const { data } = await supabase.from('profiles').select('id, first_name, last_name, role');
            setProfiles(data || []);
        } catch (err) {
            console.error('Failed to fetch profiles:', err);
        }
    };

    const handleAddTask = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!newTaskTitle.trim()) return;

        setAddingTask(true);
        try {
            const res = await fetch('/api/projects/tasks', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    project_id: project.id,
                    title: newTaskTitle.trim()
                })
            });

            if (res.ok) {
                setNewTaskTitle('');
                fetchTasks();
            }
        } catch (error) {
            console.error('Failed to add task:', error);
        } finally {
            setAddingTask(false);
        }
    };

    const toggleTask = async (task: Task) => {
        try {
            const res = await fetch('/api/projects/tasks', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    id: task.id,
                    completed: !task.completed
                })
            });

            if (res.ok) {
                setTasks(tasks.map(t => t.id === task.id ? { ...t, completed: !t.completed } : t));
            }
        } catch (error) {
            console.error('Failed to toggle task:', error);
        }
    };

    const deleteTask = async (id: string) => {
        if (!confirm('Are you sure you want to delete this task?')) return;

        try {
            const res = await fetch(`/api/projects/tasks?id=${id}`, {
                method: 'DELETE'
            });

            if (res.ok) {
                setTasks(tasks.filter(t => t.id !== id));
            }
        } catch (error) {
            console.error('Failed to delete task:', error);
        }
    };

    const completedCount = tasks.filter(t => t.completed).length;
    const progressPercent = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0;

    if (!isOpen) return null;

    return (
        <div className="modal-overlay" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
            <div 
                ref={modalRef}
                className="modal-content animate-slide-up" 
                style={{ 
                    maxWidth: '700px', 
                    height: '80vh', 
                    display: 'flex', 
                    flexDirection: 'column',
                    overflow: 'hidden',
                    background: 'var(--bg-main)',
                    borderRadius: '24px',
                    border: '1px solid var(--border-light)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }}
            >
                {/* Header */}
                <div style={{ padding: '24px 32px', borderBottom: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.02)' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                        <div>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '4px' }}>
                                <span style={{ fontSize: '12px', fontWeight: 700, color: 'var(--primary)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Project Workspace</span>
                                <span style={{ padding: '2px 8px', borderRadius: '4px', background: 'rgba(99, 102, 241, 0.1)', color: 'var(--primary)', fontSize: '10px', fontWeight: 700 }}>{project.status}</span>
                            </div>
                            <h2 style={{ fontSize: '24px', fontWeight: 700, color: 'var(--text-primary)', margin: 0 }}>{project.name}</h2>
                        </div>
                        <button className="modal-close" onClick={onClose} style={{ background: 'var(--bg-element)', borderRadius: '12px', padding: '8px' }}>
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                        </button>
                    </div>

                    {/* Progress Bar */}
                    <div style={{ marginTop: '24px' }}>
                        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', fontWeight: 600, marginBottom: '8px' }}>
                            <span style={{ color: 'var(--text-secondary)' }}>Project Roadmap</span>
                            <span style={{ color: 'var(--primary)' }}>{progressPercent}% Complete</span>
                        </div>
                        <div style={{ width: '100%', height: '8px', background: 'var(--bg-element)', borderRadius: '4px', overflow: 'hidden' }}>
                            <div style={{ width: `${progressPercent}%`, height: '100%', background: 'linear-gradient(90deg, var(--primary), #818cf8)', transition: 'width 0.5s ease' }}></div>
                        </div>
                    </div>
                </div>

                {/* Task List */}
                <div style={{ flex: 1, overflowY: 'auto', padding: '32px' }}>
                    <form onSubmit={handleAddTask} style={{ marginBottom: '32px' }}>
                        <div style={{ position: 'relative' }}>
                            <input 
                                type="text"
                                placeholder="Add a new milestone or deliverable..."
                                value={newTaskTitle}
                                onChange={(e) => setNewTaskTitle(e.target.value)}
                                style={{ 
                                    width: '100%', 
                                    padding: '16px 20px', 
                                    paddingRight: '120px',
                                    borderRadius: '16px', 
                                    border: '2px solid var(--border-light)', 
                                    background: 'rgba(255,255,255,0.03)',
                                    color: 'var(--text-primary)',
                                    fontSize: '15px',
                                    transition: 'all 0.2s focus'
                                }}
                                disabled={addingTask}
                            />
                            <button 
                                type="submit" 
                                className="btn-primary"
                                disabled={addingTask || !newTaskTitle.trim()}
                                style={{ 
                                    position: 'absolute', 
                                    right: '8px', 
                                    top: '8px', 
                                    bottom: '8px',
                                    padding: '0 20px',
                                    borderRadius: '10px'
                                }}
                            >
                                {addingTask ? 'Saving...' : 'Add Task'}
                            </button>
                        </div>
                    </form>

                    {loading ? (
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', height: '100%', color: 'var(--text-muted)' }}>
                            <div className="spinner" style={{ marginBottom: '16px' }}></div>
                            <span>Syncing roadmap...</span>
                        </div>
                    ) : tasks.length === 0 ? (
                        <div style={{ textAlign: 'center', padding: '60px 0', border: '2px dashed var(--border-light)', borderRadius: '24px', background: 'rgba(255,255,255,0.01)' }}>
                            <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'var(--bg-element)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M12 5v14M5 12h14"/></svg>
                            </div>
                            <h3 style={{ fontSize: '18px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>No Tasks Defined</h3>
                            <p style={{ color: 'var(--text-muted)', fontSize: '14px', maxWidth: '300px', margin: '0 auto' }}>Break down your project into manageable milestones to track progress effectively.</p>
                        </div>
                    ) : (
                        <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                            {tasks.map((task) => (
                                <div 
                                    key={task.id}
                                    style={{ 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        padding: '16px 20px', 
                                        background: task.completed ? 'rgba(255,255,255,0.01)' : 'var(--bg-surface)', 
                                        borderRadius: '16px', 
                                        border: '1px solid var(--border-light)',
                                        transition: 'all 0.2s',
                                        opacity: task.completed ? 0.7 : 1
                                    }}
                                >
                                    <button 
                                        onClick={() => toggleTask(task)}
                                        style={{ 
                                            width: '24px', 
                                            height: '24px', 
                                            borderRadius: '7px', 
                                            border: `2px solid ${task.completed ? 'var(--success)' : 'var(--border-light)'}`, 
                                            background: task.completed ? 'var(--success)' : 'transparent',
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'center',
                                            cursor: 'pointer',
                                            padding: 0,
                                            marginRight: '16px',
                                            flexShrink: 0
                                        }}
                                    >
                                        {task.completed && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4"><path d="M20 6L9 17l-5-5"/></svg>}
                                    </button>
                                    
                                    <div style={{ flex: 1 }}>
                                        <div style={{ 
                                            fontSize: '15px', 
                                            fontWeight: 600, 
                                            color: task.completed ? 'var(--text-muted)' : 'var(--text-primary)',
                                            textDecoration: task.completed ? 'line-through' : 'none',
                                            marginBottom: '2px'
                                        }}>
                                            {task.title}
                                        </div>
                                        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', fontSize: '11px', color: 'var(--text-muted)' }}>
                                            <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
                                                <div style={{ width: '6px', height: '6px', borderRadius: '50%', background: task.priority === 'High' ? '#ef4444' : task.priority === 'Medium' ? '#f59e0b' : '#10b981' }}></div>
                                                {task.priority || 'Medium'} Priority
                                            </span>
                                            {task.assigned_user && (
                                                <span style={{ background: 'var(--bg-element)', padding: '2px 6px', borderRadius: '4px' }}>
                                                    Assigned: {task.assigned_user.first_name}
                                                </span>
                                            )}
                                        </div>
                                    </div>

                                    <button 
                                        onClick={() => deleteTask(task.id)}
                                        style={{ 
                                            padding: '8px', 
                                            background: 'transparent', 
                                            border: 'none', 
                                            color: 'rgba(239, 68, 68, 0.4)', 
                                            cursor: 'pointer',
                                            borderRadius: '8px'
                                        }}
                                        className="hover-danger"
                                    >
                                        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/></svg>
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                {/* Footer Info */}
                <div style={{ padding: '20px 32px', borderTop: '1px solid var(--border-light)', background: 'rgba(255,255,255,0.01)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                    <div style={{ fontSize: '13px', color: 'var(--text-secondary)' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{completedCount}</span> of <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>{tasks.length}</span> milestones achieved
                    </div>
                    <div style={{ fontSize: '11px', color: 'var(--text-muted)', fontStyle: 'italic' }}>
                        Tasks are automatically saved and synced with the team.
                    </div>
                </div>
            </div>

            <style jsx>{`
                .animate-slide-up { animation: slideUp 0.4s cubic-bezier(0.16, 1, 0.3, 1) forwards; }
                @keyframes slideUp { from { transform: translateY(30px); opacity: 0; } to { transform: translateY(0); opacity: 1; } }
                .hover-danger:hover { color: #ef4444 !important; background: rgba(239, 68, 68, 0.1) !important; }
            `}</style>
        </div>
    );
}
