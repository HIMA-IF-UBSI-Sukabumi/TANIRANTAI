import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function OrderHistory() {
    return (
        <AuthenticatedLayout title="Riwayat Pesanan">
            <Head title="Riwayat Pesanan" />
            <SectionPlaceholder
                title="Riwayat Transaksi Selesai & Dibatalkan"
                description="Arsip pesanan B2B yang telah selesai atau dibatalkan beserta ringkasan pembayaran."
                badge="Buyer"
            />
        </AuthenticatedLayout>
    );
}
