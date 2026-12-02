import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function Dashboard() {
    return (
        <AuthenticatedLayout title="Ringkasan Kebun">
            <Head title="Dashboard Petani" />
            <SectionPlaceholder
                title="Ringkasan Kebun & Listing Panen"
                description="Pantau listing panen aktif, sisa stok terpesan, serta estimasi pendapatan dari escrow."
                badge="Petani"
            />
        </AuthenticatedLayout>
    );
}
