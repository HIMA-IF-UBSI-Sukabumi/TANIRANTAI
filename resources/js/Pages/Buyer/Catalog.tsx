import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Catalog() {
    return (
        <AuthenticatedLayout title="Katalog Panen">
            <Head title="Katalog Panen" />
            <SectionPlaceholder
                title="Katalog Pre-Order Panen B2B"
                description="Jelajahi komoditas hortikultura aktif, estimasi tanggal panen, sisa stok, dan harga B2B per kilogram."
                badge="Buyer"
            />
        </AuthenticatedLayout>
    );
}
