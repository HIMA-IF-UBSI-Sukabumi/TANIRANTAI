import { Head } from '@inertiajs/react';
import SectionPlaceholder from '@/Components/SectionPlaceholder';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export default function StockIncoming() {
    return (
        <AuthenticatedLayout title="Stok Masuk">
            <Head title="Stok Masuk" />
            <SectionPlaceholder
                title="Penerimaan Stok Panen dari Petani"
                description="Catat kedatangan komoditas dari petani binaan sebelum memasuki tahap inspeksi Quality Control."
                badge="Gapoktan Hub"
            />
        </AuthenticatedLayout>
    );
}
