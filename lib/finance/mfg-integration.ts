import { createClient } from '@supabase/supabase-js';

const supabaseAdmin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
);

/**
 * Finds a GL account by name or code.
 */
async function getAccount(orgId: string, search: string) {
    const { data } = await supabaseAdmin
        .from('gl_accounts')
        .select('id')
        .eq('organization_id', orgId)
        .or(`account_name.ilike.%${search}%,account_code.eq.${search}`)
        .limit(1)
        .single();
    return data?.id;
}

/**
 * Helper to log an immutable stock transaction for audit trails.
 */
async function createStockTransaction(data: {
    orgId: string,
    itemId: string,
    qty: number,
    type: 'ISSUE' | 'RECEIPT' | 'ADJUSTMENT',
    refModule: string,
    refId: string,
    unitCost: number,
    userId: string
}) {
    await supabaseAdmin
        .from('stock_transactions')
        .insert([{
            organization_id: data.orgId,
            item_id: data.itemId,
            qty_change: data.qty,
            transaction_type: data.type,
            reference_module: data.refModule,
            reference_id: data.refId,
            unit_cost: data.unitCost,
            total_cost: data.qty * data.unitCost,
            created_by: data.userId
        }]);
}

/**
 * Automated Journal Entry for Issuing Raw Materials to Production (WIP)
 */
export async function postMaterialIssue(orderId: string, orgId: string, userId: string) {
    // 1. Fetch Order and Materials
    const { data: order, error: orderError } = await supabaseAdmin
        .from('production_orders')
        .select(`
            id, order_number,
            materials:production_materials (
                id, required_quantity, component_item_id,
                component:component_item_id ( id, unit_cost, item_name )
            )
        `)
        .eq('id', orderId)
        .single();

    if (orderError || !order) throw new Error('Order not found');

    // 2. Calculate Total Cost
    let totalCost = 0;
    const stockUpdates = [];

    for (const mat of (order.materials as any[])) {
        const cost = (mat.component.unit_cost || 0) * mat.required_quantity;
        totalCost += cost;
        stockUpdates.push({
            id: mat.component_item_id,
            qty: mat.required_quantity,
            unit_cost: mat.component.unit_cost || 0
        });
    }

    if (totalCost === 0) return { message: 'Zero cost material issue, skipping journal.' };

    // 3. Find Accounts
    const wipAccountId = await getAccount(orgId, 'Work in Progress');
    const rawMaterialsAccountId = await getAccount(orgId, 'Raw Materials');

    if (!wipAccountId || !rawMaterialsAccountId) {
        throw new Error('Manufacturing accounts (WIP or Raw Materials) not found in COA.');
    }

    // 4. Create Journal Entry
    const ref = `MFG-ISS-${order.order_number}-${Date.now().toString().slice(-4)}`;
    const { data: entry, error: entryError } = await supabaseAdmin
        .from('journal_entries')
        .insert([{
            organization_id: orgId,
            reference_number: ref,
            date: new Date().toISOString().split('T')[0],
            description: `Material issue for Work Order ${order.order_number}`,
            created_by: userId,
            status: 'posted'
        }])
        .select()
        .single();

    if (entryError) throw entryError;

    // 5. Create Lines
    await supabaseAdmin.from('journal_lines').insert([
        { entry_id: entry.id, account_id: wipAccountId, debit: totalCost, credit: 0, description: `WIP increase for ${order.order_number}` },
        { entry_id: entry.id, account_id: rawMaterialsAccountId, debit: 0, credit: totalCost, description: `Raw material reduction for ${order.order_number}` }
    ]);

    // 6. Update Inventory Stock & Log Transactions
    for (const update of stockUpdates) {
        // Log Audit Trail
        await createStockTransaction({
            orgId,
            itemId: update.id,
            qty: -update.qty, // Negative for issue
            type: 'ISSUE',
            refModule: 'MFG',
            refId: orderId,
            unitCost: update.unit_cost,
            userId
        });

        // Update Balance
        const { data: currentInv } = await supabaseAdmin
            .from('inventory_items')
            .select('stock_on_hand')
            .eq('id', update.id)
            .single();
        
        const newStock = (currentInv?.stock_on_hand || 0) - update.qty;
        
        await supabaseAdmin
            .from('inventory_items')
            .update({ stock_on_hand: newStock })
            .eq('id', update.id);
    }

    return { journal_id: entry.id, reference: ref, total_material_cost: totalCost };
}

/**
 * Automated Journal Entry for Receiving Finished Goods from Production
 * Includes Labor and Overhead costs.
 */
export async function postProductionCompletion(orderId: string, orgId: string, userId: string) {
    // 1. Fetch Order (including labor/overhead fields)
    const { data: order, error: orderError } = await supabaseAdmin
        .from('production_orders')
        .select(`
            id, order_number, planned_quantity, item_id,
            labor_hours_estimated, labor_rate_estimated, overhead_percentage,
            materials:production_materials (
                required_quantity,
                component:component_item_id ( unit_cost )
            )
        `)
        .eq('id', orderId)
        .single();

    if (orderError || !order) throw new Error('Order not found');

    // 2. Calculate Costs
    // A. Material Cost
    let materialCost = 0;
    for (const mat of (order.materials as any[])) {
        materialCost += (mat.component.unit_cost || 0) * mat.required_quantity;
    }

    // B. Labor Cost
    const laborCost = (order.labor_hours_estimated || 0) * (order.labor_rate_estimated || 0);

    // C. Overhead Allocation
    const overheadCost = (materialCost + laborCost) * ((order.overhead_percentage || 0) / 100);

    const totalProductionCost = materialCost + laborCost + overheadCost;

    // 3. Find Accounts
    const fgAccountId = await getAccount(orgId, 'Finished Goods');
    const wipAccountId = await getAccount(orgId, 'Work in Progress');
    const laborSalaryAccountId = await getAccount(orgId, '5101'); // User confirmed 5101
    const overheadAccountId = await getAccount(orgId, '5102'); // Proposed 5102

    if (!fgAccountId || !wipAccountId) {
        throw new Error('Manufacturing asset accounts (WIP/FG) not found.');
    }

    // 4. Create Journal Entry
    const ref = `MFG-REC-${order.order_number}-${Date.now().toString().slice(-4)}`;
    const { data: entry, error: entryError } = await supabaseAdmin
        .from('journal_entries')
        .insert([{
            organization_id: orgId,
            reference_number: ref,
            date: new Date().toISOString().split('T')[0],
            description: `Production completion for ${order.order_number} (Mat+Lab+OH)`,
            created_by: userId,
            status: 'posted'
        }])
        .select()
        .single();

    if (entryError) throw entryError;

    // 5. Create Lines
    const lines = [
        // Debit Finished Goods for total cost
        { entry_id: entry.id, account_id: fgAccountId, debit: totalProductionCost, credit: 0, description: `FG Receipt: ${order.order_number}` },
        // Credit WIP for materials portion only (since Labor & OH are recognized below)
        { entry_id: entry.id, account_id: wipAccountId, debit: 0, credit: materialCost, description: `WIP Clear: ${order.order_number}` }
    ];

    // Combine Recognition and Completion into one JE:
    if (laborCost > 0 && laborSalaryAccountId) {
        lines.push({ entry_id: entry.id, account_id: laborSalaryAccountId, debit: 0, credit: laborCost, description: `Labor Absorption: ${order.order_number}` });
    }
    
    if (overheadCost > 0 && overheadAccountId) {
        lines.push({ entry_id: entry.id, account_id: overheadAccountId, debit: 0, credit: overheadCost, description: `Overhead Allocation: ${order.order_number}` });
    }

    await supabaseAdmin.from('journal_lines').insert(lines);

    // 6. Update Finished Goods Inventory Stock & Log Transaction
    const { data: currentFG } = await supabaseAdmin
        .from('inventory_items')
        .select('stock_on_hand, unit_cost')
        .eq('id', order.item_id)
        .single();
    
    const newStock = (currentFG?.stock_on_hand || 0) + order.planned_quantity;
    
    // Update FG stock
    await supabaseAdmin
        .from('inventory_items')
        .update({ stock_on_hand: newStock })
        .eq('id', order.item_id);

    // Log Transaction
    await createStockTransaction({
        orgId,
        itemId: order.item_id,
        qty: order.planned_quantity,
        type: 'RECEIPT',
        refModule: 'MFG',
        refId: orderId,
        unitCost: totalProductionCost / order.planned_quantity, // New calculated unit cost
        userId
    });

    // 7. Store the actual costs on the production order for history
    await supabaseAdmin
        .from('production_orders')
        .update({
            actual_labor_cost: laborCost,
            actual_overhead_cost: overheadCost,
            updated_at: new Date().toISOString()
        })
        .eq('id', orderId);

    return { 
        journal_id: entry.id, 
        reference: ref, 
        total_cost: totalProductionCost,
        breakdown: { material: materialCost, labor: laborCost, overhead: overheadCost }
    };
}
