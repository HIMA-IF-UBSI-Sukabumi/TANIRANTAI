import { Head, useForm, usePage } from '@inertiajs/react';
import { CheckCircle2, Crosshair, MapPin, ShieldCheck } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { BusinessType, BuyerProfile, PageProps } from '@/types';

interface BusinessProfileProps {
    profile?: Partial<BuyerProfile> | null;
}

const BUSINESS_TYPES: { value: BusinessType; label: string }[] = [
    { value: 'CAFE', label: 'Kafe / Coffee Shop' },
    { value: 'RESTAURANT', label: 'Restoran / Rumah Makan' },
    { value: 'CATERING', label: 'Jasa Katering' },
    { value: 'HOTEL', label: 'Hotel & Hospitality' },
    { value: 'RETAIL', label: 'Ritel / Minimarket' },
];

export default function BusinessProfile({ profile }: BusinessProfileProps) {
    const { auth } = usePage<PageProps>().props;
    const [locating, setLocating] = useState(false);
    const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);

    const { data, setData, put, processing, errors, recentlySuccessful } =
        useForm({
            business_name: profile?.business_name ?? auth.user?.name ?? '',
            business_type: (profile?.business_type ?? '') as BusinessType,
            outlet_address: profile?.outlet_address ?? '',
            latitude: profile?.latitude ?? '',
            longitude: profile?.longitude ?? '',
            pic_name: profile?.pic_name ?? auth.user?.name ?? '',
            pic_phone: profile?.pic_phone ?? auth.user?.phone_number ?? '',
        });

    const handleGetGps = () => {
        if (!navigator.geolocation) {
            setGpsFeedback(
                'Browser Anda tidak mendukung fitur geolokasi otomatis.'
            );
            return;
        }

        setLocating(true);
        setGpsFeedback(null);

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setData((prev) => ({
                    ...prev,
                    latitude: position.coords.latitude.toFixed(8),
                    longitude: position.coords.longitude.toFixed(8),
                }));
                setLocating(false);
                setGpsFeedback('Koordinat GPS outlet berhasil diperbarui.');
            },
            () => {
                setLocating(false);
                setGpsFeedback(
                    'Gagal mengambil lokasi GPS. Pastikan izin lokasi diaktifkan atau isi manual.'
                );
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put('/buyer/profile', {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout title="Profil Bisnis B2B">
            <Head title="Profil Bisnis" />

            <div className="max-w-[1080px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Main Form Card */}
                <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-lg p-6">
                    <div className="pb-4 border-b border-[#E5E7EB] flex items-center justify-between">
                        <div>
                            <h2 className="text-base font-semibold text-gray-900">
                                Identitas Entitas &amp; Lokasi Outlet
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Data ini digunakan kurir Gapoktan Hub untuk
                                pengiriman dan verifikasi Proof of Delivery
                                (POD).
                            </p>
                        </div>
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                            <CheckCircle2 className="w-3 h-3" />
                            B2B
                        </span>
                    </div>

                    {recentlySuccessful && (
                        <div className="mt-4 rounded-md border border-[#DCFCE7] bg-[#F0FDF4] px-4 py-3 text-xs text-[#15803D]">
                            Profil bisnis B2B berhasil disimpan.
                        </div>
                    )}

                    <form onSubmit={submit} className="mt-5 space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="business_name"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nama Usaha / Outlet
                                </label>
                                <input
                                    id="business_name"
                                    type="text"
                                    value={data.business_name}
                                    onChange={(e) =>
                                        setData('business_name', e.target.value)
                                    }
                                    required
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.business_name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.business_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="business_type"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Kategori Bisnis
                                </label>
                                <select
                                    id="business_type"
                                    value={data.business_type}
                                    onChange={(e) =>
                                        setData(
                                            'business_type',
                                            e.target.value as BusinessType
                                        )
                                    }
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                >
                                    <option value="" disabled>
                                        Pilih kategori bisnis
                                    </option>
                                    {BUSINESS_TYPES.map((type) => (
                                        <option
                                            key={type.value}
                                            value={type.value}
                                        >
                                            {type.label}
                                        </option>
                                    ))}
                                </select>
                                {errors.business_type && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.business_type}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="pic_name"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nama PIC Penerima Barang
                                </label>
                                <input
                                    id="pic_name"
                                    type="text"
                                    value={data.pic_name}
                                    onChange={(e) =>
                                        setData('pic_name', e.target.value)
                                    }
                                    required
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.pic_name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.pic_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="pic_phone"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nomor WhatsApp PIC
                                </label>
                                <input
                                    id="pic_phone"
                                    type="text"
                                    value={data.pic_phone}
                                    onChange={(e) =>
                                        setData('pic_phone', e.target.value)
                                    }
                                    required
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                />
                                {errors.pic_phone && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.pic_phone}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="outlet_address"
                                className="block text-xs font-medium text-gray-700"
                            >
                                Alamat Lengkap Bongkar Muat Outlet
                            </label>
                            <textarea
                                id="outlet_address"
                                rows={3}
                                value={data.outlet_address}
                                onChange={(e) =>
                                    setData('outlet_address', e.target.value)
                                }
                                required
                                placeholder="Jl. Braga No. 88, Kota Bandung, Jawa Barat"
                                className="mt-1.5 block w-full p-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                            />
                            {errors.outlet_address && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.outlet_address}
                                </p>
                            )}
                        </div>

                        {/* GPS Coordinates Section */}
                        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div>
                                    <h3 className="text-xs font-semibold text-gray-900">
                                        Koordinat GPS Titik Pengiriman
                                    </h3>
                                    <p className="text-[11px] text-gray-500">
                                        Digunakan untuk validasi jarak foto POD
                                        kurir.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    disabled={locating}
                                    onClick={handleGetGps}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D] bg-white hover:bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] disabled:opacity-50 cursor-pointer shrink-0"
                                >
                                    <Crosshair className="w-3.5 h-3.5" />
                                    {locating
                                        ? 'Mengambil Lokasi...'
                                        : 'Ambil Koordinat GPS'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label
                                        htmlFor="latitude"
                                        className="block text-[11px] font-medium text-gray-600"
                                    >
                                        Latitude
                                    </label>
                                    <input
                                        id="latitude"
                                        type="text"
                                        value={data.latitude}
                                        onChange={(e) =>
                                            setData('latitude', e.target.value)
                                        }
                                        required
                                        className="mt-1 block w-full h-9 px-3 font-mono text-xs bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.latitude && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.latitude}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="longitude"
                                        className="block text-[11px] font-medium text-gray-600"
                                    >
                                        Longitude
                                    </label>
                                    <input
                                        id="longitude"
                                        type="text"
                                        value={data.longitude}
                                        onChange={(e) =>
                                            setData('longitude', e.target.value)
                                        }
                                        required
                                        className="mt-1 block w-full h-9 px-3 font-mono text-xs bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.longitude && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.longitude}
                                        </p>
                                    )}
                                </div>
                            </div>

                            {gpsFeedback && (
                                <p className="text-[11px] text-[#15803D]">
                                    {gpsFeedback}
                                </p>
                            )}
                        </div>

                        <div className="pt-2 flex justify-end">
                            <button
                                type="submit"
                                disabled={processing}
                                className="rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Profil Bisnis'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Right Contextual Panel */}
                <div className="lg:col-span-4 space-y-4">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900">
                                Verifikasi Lokasi Outlet
                            </h3>
                            <MapPin className="w-4 h-4 text-[#15803D]" />
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed">
                            Titik GPS yang akurat membantu armada Gapoktan Hub
                            memastikan barang tiba tepat di gudang atau dapur
                            outlet Anda sebelum jendela verifikasi 12 jam
                            dimulai.
                        </p>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-3">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900">
                                Proteksi Buyer B2B
                            </h3>
                            <ShieldCheck className="w-4 h-4 text-[#15803D]" />
                        </div>
                        <p className="text-xs text-gray-600 leading-relaxed">
                            Setiap transaksi B2B dilindungi oleh sistem Escrow
                            Xendit dan hak pengajuan komplain selama 12 jam
                            setelah barang diterima.
                        </p>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
