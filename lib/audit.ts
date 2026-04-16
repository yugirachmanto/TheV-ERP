import { createClient } from '@/lib/supabase/server';

export type AuditAction = 
  | 'PO_CREATED' | 'PO_APPROVED' | 'PO_CANCELLED' | 'PO_EDITED'
  | 'PROJECT_CREATED' | 'PROJECT_STATUS_CHANGED' | 'PROJECT_EDITED'
  | 'USER_ROLE_CHANGED' | 'ITEM_STOCK_ADJUSTED'
  | 'JOURNAL_ENTRY_POSTED' | 'INVOICE_PAID' | 'INVOICE_CREATED'
  | 'SO_CREATED' | 'AR_INVOICE_CREATED' | 'AR_PAYMENT_RECEIVED'
  | 'ASSET_CREATED' | 'ASSET_DEPRECIATED';

/**
 * Record an audit log entry in the database.
 * Use this on the server-side only.
 */
export async function recordAuditLog(
    userId: string,
    action: AuditAction,
    entityType: string,
    entityId: string,
    oldValue: any = null,
    newValue: any = null
) {
    const supabase = await createClient();
    
    try {
        const { error } = await supabase
            .from('audit_logs')
            .insert({
                user_id: userId,
                action,
                entity_type: entityType,
                entity_id: entityId,
                old_value: oldValue,
                new_value: newValue
            });

        if (error) {
            console.error('🔥 Audit Log Failed:', error);
            // We don't throw here to avoid breaking the main transaction, 
            // but in production you might want stricter handling.
        } else {
            console.log(`📝 Audit Logged: ${action} on ${entityType}:${entityId}`);
        }
    } catch (e) {
        console.error('🔥 Audit Logging Exception:', e);
    }
}
