import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface OrderDetailProps {
    orderId: string;
}

export default function OrderDetail({ orderId }: OrderDetailProps) {
    return (
        <AuthenticatedLayout title="Detail Pesanan">
            <Head title="Detail Pesanan" />
            <SectionPlaceholder
                title={`Detail Pre-Order (${orderId})`}
                description="Rincian tagihan, laporan QC Gapoktan, bukti serah terima (POD), dan pengajuan sengketa."
                badge="Buyer"
            />
        </AuthenticatedLayout>
    );
}
