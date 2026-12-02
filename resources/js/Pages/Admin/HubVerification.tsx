import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function HubVerification() {
    return (
        <AuthenticatedLayout title="Verifikasi Hub">
            <Head title="Verifikasi Hub" />
            <SectionPlaceholder
                title="Verifikasi Gapoktan Hub"
                description="Kelola status verifikasi Gapoktan Hub, rekening bank pencairan, dan pemantauan tingkat sengketa."
                badge="Admin"
            />
        </AuthenticatedLayout>
    );
}
