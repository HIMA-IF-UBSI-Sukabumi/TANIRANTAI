import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface DeliveryDetailProps {
    orderId: string;
}

export default function DeliveryDetail({ orderId }: DeliveryDetailProps) {
    return (
        <AuthenticatedLayout title="Detail Pengiriman">
            <Head title="Detail Pengiriman" />
            <SectionPlaceholder
                title={`Detail Pengiriman (${orderId})`}
                description="Informasi kurir, titik koordinat tujuan outlet, serta unggah foto bukti penerimaan barang."
                badge="Gapoktan Hub"
            />
        </AuthenticatedLayout>
    );
}
