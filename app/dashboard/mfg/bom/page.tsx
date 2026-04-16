'use client';

import { useState, useEffect } from 'react';
import { formatDate } from '@/app/lib/settings';

export default function BOMPage() {
    const [boms, setBoms] = useState<any[]>([]);
    const [inventory, setInventory] = useState<any[]>([]);
    const [loading, setLoading] = useState(true);
    const [showNewModal, setShowNewModal] = useState(false);
    
    const [newBOM, setNewBOM] = useState({
        parent_item_id: '',
        components: [{ component_item_id: '', quantity_required: 1 }]
    });

    const fetchData = async () => {
        setLoading(true);
        try {
            const [bomRes, invRes] = await Promise.all([
                fetch('/api/mfg/bom'),
                fetch('/api/procurement/inventory')
            ]);
            if (bomRes.ok) {
                const data = await bomRes.json();
                setBoms(data);
            }
            if (invRes.ok) {
                const iData = await invRes.json();
                setInventory(iData);
            }
        } catch (error) {
            console.error('Failed to fetch data:', error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchData();
    }, []);

    const handleAddComponent = () => {
        setNewBOM({
            ...newBOM,
            components: [...newBOM.components, { component_item_id: '', quantity_required: 1 }]
        });
    };

    const handleComponentChange = (index: number, field: string, value: any) => {
        const newComponents = [...newBOM.components];
        (newComponents[index] as any)[field] = value;
        setNewBOM({ ...newBOM, components: newComponents });
    };

    const handleRemoveComponent = (index: number) => {
        const newComponents = [...newBOM.components];
        newComponents.splice(index, 1);
        setNewBOM({ ...newBOM, components: newComponents });
    };

    const handleCreate = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await fetch('/api/mfg/bom', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(newBOM),
            });
            if (res.ok) {
                setShowNewModal(false);
                setNewBOM({
                    parent_item_id: '',
                    components: [{ component_item_id: '', quantity_required: 1 }]
                });
                fetchData();
            }
        } catch (error) {
            console.error('Failed to create BOM:', error);
        }
    };

    // Grouping BOM lines by parent item for the display table
    const groupedBOMs = boms.reduce((acc: any, line: any) => {
        const parentId = line.parent?.id;
        if (!acc[parentId]) {
            acc[parentId] = {
                parent_name: line.parent?.item_name,
                parent_sku: line.parent?.sku_code,
                components: []
            };
        }
        acc[parentId].components.push(line);
        return acc;
    }, {});

    return (
        <div className="admin-page">
            <header className="dashboard__header" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                    <h1>Bill of Materials (BOM)</h1>
                    <p className="text-secondary">Define product recipes and assembly instructions.</p>
                </div>
                <button 
                    onClick={() => setShowNewModal(true)}
                    className="btn btn-primary"
                    style={{ padding: '10px 20px', borderRadius: '12px', fontWeight: 600 }}
                >
                    + Define New Recipe (BOM)
                </button>
            </header>

            <div className="dashboard__content">
                <div className="panel">
                    <div className="table-responsive">
                        <table className="data-table">
                            <thead>
                                <tr>
                                    <th>Finished Good</th>
                                    <th>Components</th>
                                    <th>Last Updated</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={3} className="text-center py-8 text-secondary">Loading recipes...</td></tr>
                                ) : Object.keys(groupedBOMs).length > 0 ? (
                                    Object.keys(groupedBOMs).map((parentId) => (
                                        <tr key={parentId}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{groupedBOMs[parentId].parent_name}</div>
                                                <div style={{ fontSize: '12px', color: 'var(--primary)' }}>{groupedBOMs[parentId].parent_sku}</div>
                                            </td>
                                            <td>
                                                <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '13px' }}>
                                                    {groupedBOMs[parentId].components.map((c: any) => (
                                                        <li key={c.id}>
                                                            {c.component?.item_name}: <strong>{c.quantity_required} {c.component?.uom}</strong>
                                                        </li>
                                                    ))}
                                                </ul>
                                            </td>
                                            <td>{formatDate(groupedBOMs[parentId].components[0].updated_at)}</td>
                                        </tr>
                                    ))
                                ) : (
                                    <tr><td colSpan={3} className="text-center py-8 text-secondary">No BOMs defined. Click "New Recipe" to start.</td></tr>
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>

            {showNewModal && (
                <div className="modal-overlay" onClick={() => setShowNewModal(false)}>
                    <div className="modal-content" onClick={(e) => e.stopPropagation()} style={{ width: '650px' }}>
                        <div className="modal-header">
                            <h2>Define Bill of Materials</h2>
                            <button className="close-btn" onClick={() => setShowNewModal(false)}>&times;</button>
                        </div>
                        {inventory.length === 0 ? (
                            <div style={{ padding: '24px' }}>
                                <div className="alert-error" style={{ background: 'rgba(185, 28, 28, 0.1)', color: '#ef4444', padding: '16px', borderRadius: '8px', border: '1px solid rgba(185, 28, 28, 0.2)', marginBottom: '16px' }}>
                                    <strong>Master Data Missing:</strong> There are no inventory items defined in the system.
                                </div>
                                <p className="text-secondary" style={{ fontSize: '14px', marginBottom: '24px' }}>
                                    Before you can define a BOM recipe, you must first create items in the catalog. Go to the Procurement module to set up your inventory items.
                                </p>
                                <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                                    <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)}>Close</button>
                                </div>
                            </div>
                        ) : (
                        <form onSubmit={handleCreate} style={{ padding: '24px', display: 'grid', gap: '16px' }}>
                            <div className="form-group">
                                <label>Finished Good (Parent Item) *</label>
                                <select 
                                    value={newBOM.parent_item_id}
                                    onChange={(e) => setNewBOM({ ...newBOM, parent_item_id: e.target.value })}
                                    required
                                    className="chat-input"
                                    style={{ height: '48px' }}
                                >
                                    <option value="">-- Select Finished Good --</option>
                                    {inventory.map((i) => (
                                        <option key={i.id} value={i.id}>{i.item_name} ({i.sku_code})</option>
                                    ))}
                                </select>
                            </div>

                            <hr style={{ border: 'none', borderTop: '1px solid var(--border-color)', margin: '12px 0' }} />

                            <div>
                                <h3 style={{ fontSize: '15px', marginBottom: '12px' }}>Ingredients / Components</h3>
                                {newBOM.components.map((c, index) => (
                                    <div key={index} style={{ display: 'grid', gridTemplateColumns: '2fr 1fr auto', gap: '12px', marginBottom: '12px', alignItems: 'center' }}>
                                        <select 
                                            value={c.component_item_id}
                                            onChange={(e) => handleComponentChange(index, 'component_item_id', e.target.value)}
                                            required
                                            className="chat-input"
                                        >
                                            <option value="">Select Raw Material...</option>
                                            {inventory.map((i) => (
                                                <option key={i.id} value={i.id}>{i.item_name} ({i.sku_code})</option>
                                            ))}
                                        </select>
                                        <input 
                                            type="number" 
                                            step="0.000001"
                                            value={c.quantity_required}
                                            onChange={(e) => handleComponentChange(index, 'quantity_required', e.target.value)}
                                            placeholder="Qty Required"
                                            required
                                        />
                                        <button type="button" onClick={() => handleRemoveComponent(index)} style={{ padding: '8px', background: '#fee2e2', color: '#b91c1c', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>&times;</button>
                                    </div>
                                ))}
                                <button type="button" onClick={handleAddComponent} className="btn" style={{ fontSize: '13px', background: 'var(--bg-element)' }}>+ Add Component</button>
                            </div>

                            <div style={{ marginTop: '24px', display: 'flex', gap: '12px' }}>
                                <button type="submit" className="btn btn-primary" style={{ flex: 1 }}>Save Recipe</button>
                                <button type="button" className="btn btn-secondary" onClick={() => setShowNewModal(false)} style={{ flex: 1 }}>Cancel</button>
                            </div>
                        </form>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
