import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function BusinessProfile() {
    return (
        <AuthenticatedLayout title="Profil Bisnis">
            <Head title="Profil Bisnis" />
            <SectionPlaceholder
                title="Profil Bisnis & Outlet"
                description="Kelola informasi usaha, tipe bisnis, alamat pengiriman outlet, koordinat lokasi, dan kontak PIC."
                badge="Buyer"
            />
        </AuthenticatedLayout>
    );
}
