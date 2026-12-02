import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function CommissionReport() {
    return (
        <AuthenticatedLayout title="Laporan Komisi">
            <Head title="Laporan Komisi" />
            <SectionPlaceholder
                title="Laporan Komisi Hub & Pencairan"
                description="Rekapitulasi hub fee per transaksi yang ditahan di escrow maupun yang sudah dicairkan."
                badge="Gapoktan Hub"
            />
        </AuthenticatedLayout>
    );
}
