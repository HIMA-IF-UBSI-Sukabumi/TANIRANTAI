import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function IncomingOrders() {
    return (
        <AuthenticatedLayout title="Pesanan Masuk">
            <Head title="Pesanan Masuk" />
            <SectionPlaceholder
                title="Daftar Pre-Order Masuk"
                description="Konfirmasi kesiapan panen dan jadwalkan pengiriman hasil panen ke Gapoktan Hub."
                badge="Petani"
            />
        </AuthenticatedLayout>
    );
}
