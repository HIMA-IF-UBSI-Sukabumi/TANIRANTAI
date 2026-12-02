import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function CreateListing() {
    return (
        <AuthenticatedLayout title="Buat Listing Panen">
            <Head title="Buat Listing Panen" />
            <SectionPlaceholder
                title="Publikasikan Jadwal Panen Baru"
                description="Tentukan komoditas, tanggal estimasi panen, total kuantitas (kg), dan harga petani per kilogram."
                badge="Petani"
            />
        </AuthenticatedLayout>
    );
}
