import { getCurrentUser } from '@/app/lib/auth-utils';
import DashboardClientLayout from './DashboardClientLayout';

export default async function DashboardLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    const profile = await getCurrentUser();

    return (
        <DashboardClientLayout profile={profile}>
            {children}
        </DashboardClientLayout>
    );
}
