export async function getSystemSettings() {
    try {
        const res = await fetch('/api/admin/settings');
        if (!res.ok) {
            console.warn('System settings not found or unauthorized, using defaults.');
            return {
                currency_symbol: 'Rp',
                currency_code: 'IDR',
                tax_rate_ppn: '11',
                company_name: "d'Virtue ERP"
            };
        }
        return await res.json();
    } catch (error) {
        console.error('Settings fetch error:', error);
        return {
            currency_symbol: 'Rp',
            currency_code: 'IDR',
            tax_rate_ppn: '11',
            company_name: "d'Virtue ERP"
        };
    }
}

export function formatCurrency(amount: number, symbol: string = 'Rp', code: string = 'IDR') {
    // Indonesian standard Rp 1.000.000,00 but usually handled by toLocaleString
    return `${symbol} ${Number(amount).toLocaleString('id-ID', { minimumFractionDigits: 2 })}`;
}

export function formatDate(date: string | Date | null | undefined) {
    if (!date) return 'TBD';
    const d = new Date(date);
    if (isNaN(d.getTime())) return 'Invalid Date';
    // Using dd/mm/yyyy as per previous modernizing request
    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();
    return `${day}/${month}/${year}`;
}
