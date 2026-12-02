import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function MyOrders() {
    return (
        <AuthenticatedLayout title="Pesanan Saya">
            <Head title="Pesanan Saya" />
            <SectionPlaceholder
                title="Daftar Pre-Order Aktif"
                description="Pantau status pembayaran Xendit, progres panen, QC di Gapoktan Hub, hingga pengiriman ke outlet."
                badge="Buyer"
            />
        </AuthenticatedLayout>
    );
}
