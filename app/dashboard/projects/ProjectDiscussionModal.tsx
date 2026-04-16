'use client';

import { useState, useEffect, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';

interface Attachment {
    file_name: string;
    url: string;
    type: string;
}

interface Message {
    id: string;
    project_id: string;
    sender_id: string;
    sender_name: string;
    content: string;
    created_at: string;
    attachments: Attachment[];
    profiles?: {
        first_name: string;
        last_name: string;
        role: string;
    };
}

interface Project {
    id: string;
    name: string;
}

interface ProjectDiscussionModalProps {
    project: Project;
    onClose: () => void;
}

export default function ProjectDiscussionModal({ project, onClose }: ProjectDiscussionModalProps) {
    console.log('🏗️ ProjectDiscussionModal is mounting for project:', project.id);
    const supabase = createClient();
    const [messages, setMessages] = useState<Message[]>([]);
    const [loading, setLoading] = useState(true);
    const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'live' | 'error' | 'disconnected'>('connecting');
    const [currentUser, setCurrentUser] = useState<any>(null);
    const [content, setContent] = useState('');
    const [uploading, setUploading] = useState(false);
    const [pendingAttachments, setPendingAttachments] = useState<Attachment[]>([]);
    
    const fileInputRef = useRef<HTMLInputElement>(null);
    const discussionContainerRef = useRef<HTMLDivElement>(null);

    const handleRefresh = async () => {
        try {
            console.log('🔄 Manually refreshing messages...');
            const res = await fetch(`/api/projects/discussions?project_id=${project.id}`);
            if (res.ok) {
                const data = await res.json();
                setMessages(data);
                console.log(`✅ Loaded ${data.length} messages.`);
            }
        } catch (e) {
            console.error('Refresh failed:', e);
        }
    };

    // 1. Fetch Auth User and Initial Messages
    useEffect(() => {
        const initData = async () => {
            console.log('🕒 Initializing data...');
            setLoading(true);
            try {
                console.log('🔑 Checking Supabase session...');
                const { data: { user }, error: authError } = await supabase.auth.getUser();
                if (authError) console.error('❌ Auth Error:', authError);
                
                if (user) {
                    console.log('👤 User found:', user.email);
                    const { data: profile } = await supabase
                        .from('profiles')
                        .select('*')
                        .eq('id', user.id)
                        .single();
                    setCurrentUser({ ...user, ...profile });
                } else {
                    console.warn('⚠️ No user session found!');
                }

                // Initial messages load
                await handleRefresh();
                
            } catch (error) {
                console.error('Failed to init discussion:', error);
            } finally {
                setLoading(false);
            }
        };

        if (project.id) initData();
    }, [project.id]);

    // 2. Subscribe to Realtime Updates
    useEffect(() => {
        if (!project.id) return;

        console.log('🔌 STARTING Real-time subscription for:', project.id);
        setConnectionStatus('connecting');
        
        const channel = supabase
            .channel(`project_chat_${project.id}`)
            .on(
                'postgres_changes', 
                { 
                    event: 'INSERT', 
                    schema: 'public', 
                    table: 'project_discussions',
                    filter: `project_id=eq.${project.id}`
                },
                (payload: any) => {
                    console.log('🔥 NEW MESSAGE VIA REALTIME:', payload);
                    setMessages(prev => {
                        if (prev.some(m => m.id === payload.new.id)) return prev;
                        return [...prev, payload.new as Message];
                    });
                }
            )
            .subscribe((status: string, err?: Error) => {
                console.log(`📡 Real-time status for project ${project.id}:`, status);
                if (err) {
                    console.error('❌ Real-time subscription error:', err);
                    setConnectionStatus('error');
                } else {
                    if (status === 'SUBSCRIBED') {
                        setConnectionStatus('live');
                    } else if (status === 'CLOSED') {
                        setConnectionStatus('disconnected');
                    } else if (status === 'CHANNEL_ERROR') {
                        setConnectionStatus('error');
                    }
                }
            });

        return () => {
            console.log('🔌 CLEANUP: Removing channel for project:', project.id);
            supabase.removeChannel(channel);
        };
    }, [project.id]);

    useEffect(() => {
        // Auto-scroll to bottom on new message
        if (discussionContainerRef.current) {
            discussionContainerRef.current.scrollTo({
                top: discussionContainerRef.current.scrollHeight,
                behavior: 'smooth'
            });
        }
    }, [messages]);

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        setUploading(true);
        const formData = new FormData();
        formData.append('file', file);

        try {
            const res = await fetch('/api/projects/upload', {
                method: 'POST',
                body: formData,
            });

            const data = await res.json();

            if (res.ok && data.success) {
                setPendingAttachments(prev => [...prev, {
                    file_name: data.file_name,
                    url: data.url,
                    type: data.type
                }]);
            } else {
                alert(data.error || 'Failed to upload file');
            }
        } catch (error) {
            console.error('Upload error:', error);
            alert('Error connecting to upload server');
        } finally {
            setUploading(false);
            if (fileInputRef.current) fileInputRef.current.value = '';
        }
    };

    const removePendingAttachment = (index: number) => {
        setPendingAttachments(prev => prev.filter((_, i) => i !== index));
    };

    const sendMessage = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!content.trim() && pendingAttachments.length === 0) return;

        const roleDisplay = currentUser?.role ? `(${currentUser.role})` : '';
        const fullName = [currentUser?.first_name, currentUser?.last_name].filter(Boolean).join(' ') || 'User';
        const userName = `${fullName} ${roleDisplay}`.trim() || 'Anonymous';

        try {
            const res = await fetch('/api/projects/discussions', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    project_id: project.id,
                    sender_name: userName || 'User',
                    content: content.trim(),
                    attachments: pendingAttachments
                }),
            });

            const data = await res.json();

            if (res.ok) {
                // We add it manually for responsiveness, 
                // but Realtime will also try to add it (handled in useEffect filter)
                setMessages(prev => {
                    if (prev.some(m => m.id === data.data.id)) return prev;
                    return [...prev, data.data];
                });
                setContent('');
                setPendingAttachments([]);
            } else {
                const errorCode = data.code ? ` [${data.code}]` : '';
                const errorHint = data.hint ? `\nHint: ${data.hint}` : '';
                const errorDetail = data.details ? `\nDetails: ${data.details}` : '';
                alert(`Failed to sync with server:${errorCode}\n${data.error || 'Unknown error'}${errorDetail}${errorHint}`);
            }
        } catch (error: any) {
            console.error('Failed to send message:', error);
            alert(`Network or Connection error: ${error.message}`);
        }
    };

    return (
        <div className="modal-overlay" onClick={onClose} style={{ zIndex: 10000 }}>
            <div 
                className="modal-content chat-room-content" 
                style={{ 
                    width: '600px', 
                    height: '80vh', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    padding: 0,
                    borderRadius: '24px',
                    overflow: 'hidden',
                    background: 'var(--bg-root)',
                    boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)'
                }} 
                onClick={(e) => e.stopPropagation()}
            >
                {/* Header */}
                <div style={{ padding: '24px', borderBottom: '1px solid var(--border-light)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', background: 'var(--bg-surface)' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
                        <div style={{ width: '42px', height: '42px', borderRadius: '12px', background: 'linear-gradient(135deg, var(--primary), #818cf8)', display: 'flex', alignItems: 'center', justifyItems: 'center', justifyContent: 'center', color: '#fff', fontWeight: 700 }}>
                            PR
                        </div>
                        <div>
                            <h2 style={{ fontSize: '18px', fontWeight: 700, margin: 0, color: 'var(--text-primary)' }}>Project Discussions</h2>
                            <div style={{ fontSize: '13px', color: 'var(--text-secondary)', display: 'flex', alignItems: 'center', gap: '6px' }}>
                                <div style={{ 
                                    display: 'flex', 
                                    alignItems: 'center', 
                                    gap: '6px', 
                                    color: connectionStatus === 'live' ? '#10b981' : connectionStatus === 'error' ? 'var(--danger)' : 'var(--text-muted)' 
                                }}>
                                    <span className={connectionStatus === 'live' ? 'pulse-dot' : ''} style={{ 
                                        width: '8px', 
                                        height: '8px', 
                                        backgroundColor: connectionStatus === 'live' ? '#10b981' : connectionStatus === 'error' ? 'var(--danger)' : '#6b7280', 
                                        borderRadius: '50%',
                                        display: 'inline-block' 
                                    }}></span>
                                    {connectionStatus === 'live' ? 'Live' : connectionStatus === 'error' ? 'Sync Error' : 'Connecting...'}
                                </div>
                                <span style={{ opacity: 0.5 }}>•</span>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); handleRefresh(); }} 
                                    style={{ 
                                        background: 'rgba(99, 102, 241, 0.08)', 
                                        border: 'none', 
                                        color: 'var(--primary)', 
                                        cursor: 'pointer', 
                                        fontSize: '12px', 
                                        padding: '4px 8px', 
                                        display: 'flex', 
                                        alignItems: 'center', 
                                        justifyContent: 'center',
                                        gap: '6px',
                                        borderRadius: '6px',
                                        transition: 'all 0.2s',
                                        fontWeight: 600
                                    }}
                                    title="Force sync messages"
                                >
                                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" style={{ display: 'block' }}>
                                        <path d="M23 4v6h-6M1 20v-6h6M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/>
                                    </svg>
                                    <span>Sync</span>
                                </button>
                                <span style={{ opacity: 0.5 }}>•</span>
                                {project.name}
                            </div>
                        </div>
                    </div>
                    <button 
                        onClick={onClose} 
                        style={{
                            width: '32px',
                            height: '32px',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            border: '1px solid var(--border-light)',
                            borderRadius: '10px',
                            background: 'var(--bg-surface)',
                            cursor: 'pointer',
                            color: 'var(--text-secondary)',
                            transition: 'all 0.2s',
                            padding: 0
                        }}
                    >
                        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ display: 'block' }}>
                            <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
                        </svg>
                    </button>
                </div>

                {/* Thread */}
                <div 
                    ref={discussionContainerRef}
                    className="chat-thread"
                    style={{ 
                        flex: 1, 
                        overflowY: 'auto', 
                        padding: '24px', 
                        display: 'flex', 
                        flexDirection: 'column', 
                        gap: '16px',
                        scrollBehavior: 'smooth'
                    }}
                >
                    {loading ? (
                        <div style={{ margin: 'auto', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12px', color: 'var(--text-muted)' }}>
                            <div className="spinner"></div>
                            <span>Synchronizing conversation...</span>
                        </div>
                    ) : messages.length === 0 ? (
                        <div style={{ textAlign: 'center', color: 'var(--text-muted)', margin: 'auto' }}>
                            <div style={{ width: '64px', height: '64px', borderRadius: '20px', background: 'var(--bg-element)', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 16px' }}>
                                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                            </div>
                            <h3 style={{ fontSize: '16px', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>Room is quiet</h3>
                            <p style={{ fontSize: '14px' }}>Be the first to share an update or question.</p>
                        </div>
                    ) : (
                        messages.map((msg, index) => {
                            const isMe = String(msg.sender_id) === String(currentUser?.id);
                            const showName = index === 0 || messages[index - 1].sender_id !== msg.sender_id;
                            
                            return (
                                <div 
                                    key={msg.id} 
                                    style={{ 
                                        display: 'flex', 
                                        flexDirection: 'column', 
                                        alignItems: isMe ? 'flex-end' : 'flex-start',
                                        marginTop: showName ? '8px' : '0'
                                    }}
                                >
                                    {showName && (
                                        <div style={{ fontSize: '11px', fontWeight: 600, color: 'var(--text-muted)', marginBottom: '6px', marginLeft: isMe ? '0' : '4px', marginRight: isMe ? '4px' : '0', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                                            {isMe 
                                                ? `You (${currentUser?.role || 'user'})` 
                                                : (msg.profiles?.first_name 
                                                    ? `${msg.profiles.first_name} (${msg.profiles.role || 'user'})` 
                                                    : msg.sender_name)} • {new Date(msg.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                        </div>
                                    )}
                                    <div className={`chat-bubble ${isMe ? 'me' : 'other'}`}>
                                        {msg.content}
                                        
                                        {msg.attachments && msg.attachments.length > 0 && (
                                            <div style={{ marginTop: '12px', display: 'flex', flexDirection: 'column', gap: '8px' }}>
                                                {msg.attachments.map((att, idx) => (
                                                    <a 
                                                        key={idx} 
                                                        href={att.url} 
                                                        target="_blank" 
                                                        rel="noreferrer"
                                                        className="attachment-pill"
                                                    >
                                                        {att.type.startsWith('image/') ? (
                                                            <img src={att.url} alt="attachment" style={{ maxWidth: '100%', borderRadius: '12px', border: '1px solid rgba(255,255,255,0.1)' }} />
                                                        ) : (
                                                            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px' }}>
                                                                <div className="file-icon">
                                                                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                                                                </div>
                                                                <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{att.file_name}</span>
                                                            </div>
                                                        )}
                                                    </a>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            );
                        })
                    )}
                </div>

                {/* Input */}
                <div style={{ padding: '24px', borderTop: '1px solid var(--border-light)', background: 'var(--bg-surface)' }}>
                    {pendingAttachments.length > 0 && (
                        <div style={{ display: 'flex', gap: '8px', marginBottom: '16px', flexWrap: 'wrap' }}>
                            {pendingAttachments.map((att, idx) => (
                                <div key={idx} className="pending-att">
                                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M13 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><polyline points="13 2 13 9 20 9"/></svg>
                                    <span>{att.file_name}</span>
                                    <button onClick={() => removePendingAttachment(idx)}>&times;</button>
                                </div>
                            ))}
                        </div>
                    )}

                    <form onSubmit={sendMessage} style={{ display: 'flex', alignItems: 'flex-end', gap: '12px' }}>
                        <button 
                            type="button" 
                            onClick={() => fileInputRef.current?.click()}
                            className="chat-action-btn"
                            disabled={uploading}
                        >
                            {uploading ? <div className="spinner-small"></div> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21.44 11.05l-9.19 9.19a6 6 0 0 1-8.49-8.49l9.19-9.19a4 4 0 0 1 5.66 5.66l-9.2 9.19a2 2 0 0 1-2.83-2.83l8.49-8.48"/></svg>}
                        </button>
                        <input type="file" ref={fileInputRef} style={{ display: 'none' }} onChange={handleFileUpload} />
                        
                        <div style={{ flex: 1, position: 'relative' }}>
                            <input 
                                type="text" 
                                placeholder="Write a message..." 
                                value={content}
                                onChange={(e) => setContent(e.target.value)}
                                className="chat-input"
                            />
                        </div>
                        
                        <button 
                            type="submit" 
                            disabled={!content.trim() && pendingAttachments.length === 0}
                            className="chat-send-btn"
                        >
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="22" y1="2" x2="11" y2="13"/><polygon points="22 2 15 22 11 13 2 9 22 2"/></svg>
                        </button>
                    </form>
                </div>

                <style jsx>{`
                    .chat-room-content {
                        font-family: 'Inter', sans-serif;
                    }
                    .chat-close-btn {
                        background: var(--bg-element);
                        border: 1px solid var(--border-light);
                        color: var(--text-secondary);
                        width: 36px;
                        height: 36px;
                        border-radius: 10px;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        transition: all 0.2s;
                        padding: 0;
                    }
                    .chat-close-btn:hover {
                        background: var(--danger-light);
                        color: var(--danger);
                        border-color: var(--danger);
                    }
                    .pulse-dot {
                        width: 8px;
                        height: 8px;
                        background: #10b981;
                        border-radius: 50%;
                        display: inline-block;
                        animation: pulse 2s infinite;
                    }
                    @keyframes pulse {
                        0% { transform: scale(0.95); opacity: 0.5; }
                        50% { transform: scale(1.1); opacity: 1; }
                        100% { transform: scale(0.95); opacity: 0.5; }
                    }
                    .chat-bubble {
                        padding: 14px 20px;
                        max-width: 80%;
                        font-size: 14px;
                        line-height: 1.6;
                        box-shadow: 0 4px 15px rgba(0,0,0,0.1);
                        position: relative;
                        transition: transform 0.2s;
                    }
                    .chat-bubble.me {
                        background: linear-gradient(135deg, var(--primary), #6366f1);
                        color: #fff;
                        border-radius: 20px 20px 4px 20px;
                    }
                    .chat-bubble.other {
                        background: var(--bg-element);
                        color: var(--text-primary);
                        border-radius: 20px 20px 20px 4px;
                        border: 1px solid var(--border-light);
                    }
                    .attachment-pill {
                        background: rgba(0,0,0,0.2);
                        padding: 10px;
                        border-radius: 12px;
                        display: block;
                        text-decoration: none;
                        color: inherit;
                        transition: background 0.2s;
                    }
                    .attachment-pill:hover {
                        background: rgba(0,0,0,0.3);
                    }
                    .chat-input {
                        width: 100%;
                        background: var(--bg-element);
                        border: 1px solid var(--border-light);
                        color: var(--text-primary);
                        padding: 14px 18px;
                        border-radius: 16px;
                        outline: none;
                        transition: all 0.2s;
                    }
                    .chat-input:focus {
                        border-color: var(--primary);
                        box-shadow: 0 0 0 3px rgba(var(--primary-rgb), 0.1);
                    }
                    .chat-action-btn {
                        width: 48px;
                        height: 48px;
                        border-radius: 16px;
                        background: var(--bg-element);
                        border: 1px solid var(--border-light);
                        color: var(--text-secondary);
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        transition: all 0.2s;
                    }
                    .chat-action-btn:hover {
                        background: var(--primary-light);
                        color: var(--primary);
                    }
                    .chat-send-btn {
                        width: 48px;
                        height: 48px;
                        border-radius: 16px;
                        background: var(--primary);
                        color: #fff;
                        border: none;
                        display: flex;
                        align-items: center;
                        justify-content: center;
                        cursor: pointer;
                        transition: all 0.2s;
                    }
                    .chat-send-btn svg {
                        margin-left: 2px;
                    }
                    .chat-send-btn:hover {
                        transform: translateY(-2px);
                        box-shadow: 0 10px 20px -10px var(--primary);
                    }
                    .chat-send-btn:disabled {
                        opacity: 0.5;
                        cursor: not-allowed;
                        transform: none;
                    }
                    .pending-att {
                        background: var(--bg-element);
                        border: 1px solid var(--primary);
                        padding: 6px 12px;
                        border-radius: 10px;
                        display: flex;
                        align-items: center;
                        gap: 8px;
                        font-size: 12px;
                    }
                    .pending-att button {
                        border: none;
                        background: none;
                        color: var(--danger);
                        font-weight: bold;
                        cursor: pointer;
                    }
                    .spinner {
                        width: 32px;
                        height: 32px;
                        border: 3px solid rgba(255,255,255,0.1);
                        border-top-color: var(--primary);
                        border-radius: 50%;
                        animation: spin 1s infinite linear;
                    }
                    @keyframes spin {
                        to { transform: rotate(360deg); }
                    }
                `}</style>
            </div>
        </div>
    );
}
