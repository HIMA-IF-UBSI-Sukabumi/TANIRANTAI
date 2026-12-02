import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function EscrowLedger() {
    return (
        <AuthenticatedLayout title="Buku Besar Escrow">
            <Head title="Buku Besar Escrow" />
            <SectionPlaceholder
                title="Buku Besar Escrow & Pencairan"
                description="Pantau dana yang ditahan di escrow serta status disbursement Xendit ke petani, gapoktan, dan biaya platform."
                badge="Admin"
            />
        </AuthenticatedLayout>
    );
}
