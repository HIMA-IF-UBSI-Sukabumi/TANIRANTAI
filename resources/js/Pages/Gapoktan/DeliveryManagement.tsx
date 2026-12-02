import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function DeliveryManagement() {
    return (
        <AuthenticatedLayout title="Manajemen Pengiriman">
            <Head title="Manajemen Pengiriman" />
            <SectionPlaceholder
                title="Pengiriman ke Outlet Buyer"
                description="Kelola jadwal kurir, status transit, dan pencatatan Proof of Delivery (POD) untuk setiap pre-order."
                badge="Gapoktan Hub"
            />
        </AuthenticatedLayout>
    );
}
