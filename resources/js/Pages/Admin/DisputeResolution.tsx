import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function DisputeResolution() {
    return (
        <AuthenticatedLayout title="Resolusi Sengketa">
            <Head title="Resolusi Sengketa" />
            <SectionPlaceholder
                title="Resolusi Sengketa Buyer"
                description="Tinjau klaim kualitas atau selisih kuantitas, putuskan refund atau penolakan, dan kelola pencairan escrow."
                badge="Admin"
            />
        </AuthenticatedLayout>
    );
}
