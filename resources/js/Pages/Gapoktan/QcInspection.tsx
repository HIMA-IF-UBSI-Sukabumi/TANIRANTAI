import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function QcInspection() {
    return (
        <AuthenticatedLayout title="Inspeksi QC">
            <Head title="Inspeksi QC" />
            <SectionPlaceholder
                title="Inspeksi & Grading Quality Control"
                description="Input berat kotor, bobot Grade A, Grade B, Reject, serta unggah foto bukti QC di Gapoktan Hub."
                badge="Gapoktan Hub"
            />
        </AuthenticatedLayout>
    );
}
