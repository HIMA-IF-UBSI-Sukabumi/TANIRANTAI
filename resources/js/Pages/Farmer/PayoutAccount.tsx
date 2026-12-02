import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function PayoutAccount() {
    return (
        <AuthenticatedLayout title="Rekening Pencairan">
            <Head title="Rekening Pencairan" />
            <SectionPlaceholder
                title="Rekening Bank Pencairan Dana"
                description="Kelola data rekening bank penerima dana hasil panen dan pantau riwayat disbursement escrow."
                badge="Petani"
            />
        </AuthenticatedLayout>
    );
}
