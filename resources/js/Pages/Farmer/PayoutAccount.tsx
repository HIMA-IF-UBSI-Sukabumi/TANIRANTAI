import { Head, useForm } from '@inertiajs/react';
import { Check, LocateFixed, Lock, ShieldCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface HubOption {
    id: string;
    hub_name: string;
    address_text: string;
    latitude: number | string | null;
    longitude: number | string | null;
}

interface PayoutAccountProps {
    farmerProfile: {
        id: string;
        gapoktan_hub_id: string;
        hub_name: string;
        hub_address: string;
        hub_latitude: number | string | null;
        hub_longitude: number | string | null;
        land_area_m2: number;
        commodity_specialty: string;
        bank_code: string;
        bank_account_number: string;
        bank_account_holder: string;
        updated_at: string | null;
    } | null;
    hubs: HubOption[];
}

const BANK_OPTIONS = [
    { code: 'BCA', name: 'Bank Central Asia (BCA)' },
    { code: 'BRI', name: 'Bank Rakyat Indonesia (BRI)' },
    { code: 'BNI', name: 'Bank Negara Indonesia (BNI)' },
    { code: 'MANDIRI', name: 'Bank Mandiri' },
    { code: 'BSI', name: 'Bank Syariah Indonesia (BSI)' },
    { code: 'CIMB', name: 'CIMB Niaga' },
];

function distanceInKilometers(
    latitude: number,
    longitude: number,
    targetLatitude: number,
    targetLongitude: number
): number {
    const radians = (degrees: number) => (degrees * Math.PI) / 180;
    const latitudeDifference = radians(targetLatitude - latitude);
    const longitudeDifference = radians(targetLongitude - longitude);
    const haversine =
        Math.sin(latitudeDifference / 2) ** 2 +
        Math.cos(radians(latitude)) *
            Math.cos(radians(targetLatitude)) *
            Math.sin(longitudeDifference / 2) ** 2;

    return 6371 * 2 * Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine));
}

export default function PayoutAccount({
    farmerProfile,
    hubs,
}: PayoutAccountProps) {
    const [farmerLocation, setFarmerLocation] = useState<{ latitude: number; longitude: number } | null>(null);
    const [locationError, setLocationError] = useState('');
    const { data, setData, put, processing, errors, recentlySuccessful } =
        useForm({
            gapoktan_hub_id:
                farmerProfile?.gapoktan_hub_id ?? hubs[0]?.id ?? '',
            bank_code: farmerProfile?.bank_code ?? 'BCA',
            bank_account_number: farmerProfile?.bank_account_number ?? '',
            bank_account_holder: farmerProfile?.bank_account_holder ?? '',
            land_area_m2: farmerProfile?.land_area_m2 ?? 1000,
            commodity_specialty: farmerProfile?.commodity_specialty ?? '',
        });

    const selectedHub = useMemo(
        () => hubs.find((hub) => hub.id === (farmerProfile?.gapoktan_hub_id ?? data.gapoktan_hub_id)),
        [data.gapoktan_hub_id, farmerProfile?.gapoktan_hub_id, hubs]
    );

    const getDistance = (latitude: number | string | null, longitude: number | string | null) => {
        if (!farmerLocation || latitude === null || longitude === null) {
            return null;
        }

        return distanceInKilometers(
            farmerLocation.latitude,
            farmerLocation.longitude,
            Number(latitude),
            Number(longitude)
        );
    };

    const useCurrentLocation = () => {
        setLocationError('');
        if (!navigator.geolocation) {
            setLocationError('Browser tidak mendukung pengambilan lokasi.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => setFarmerLocation({ latitude: coords.latitude, longitude: coords.longitude }),
            () => setLocationError('Lokasi tidak dapat diambil. Periksa izin lokasi browser.'),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    const selectedHubDistance = selectedHub
        ? getDistance(selectedHub.latitude, selectedHub.longitude)
        : getDistance(farmerProfile?.hub_latitude ?? null, farmerProfile?.hub_longitude ?? null);

    const submit = (e: FormEvent) => {
        e.preventDefault();
        put('/farmer/payout-account', {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout title="Rekening Pencairan & Profil Lahan">
            <Head title="Rekening Pencairan" />

            <div className="max-w-[1080px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Main Form Card */}
                <div className="lg:col-span-8 bg-white border border-[#E5E7EB] rounded-lg p-6">
                    <form onSubmit={submit} className="space-y-6">
                        {/* Section 1: Bank Account */}
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900">
                                    Rekening Pencairan Xendit
                                </h2>
                                <p className="mt-0.5 text-xs text-gray-500">
                                    Dana hasil panen dari rekening escrow akan
                                    dicairkan otomatis ke rekening bank ini.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="bank_code"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Nama Bank
                                    </label>
                                    <select
                                        id="bank_code"
                                        value={data.bank_code}
                                        onChange={(e) =>
                                            setData('bank_code', e.target.value)
                                        }
                                        className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                    >
                                        {BANK_OPTIONS.map((bank) => (
                                            <option
                                                key={bank.code}
                                                value={bank.code}
                                            >
                                                {bank.name}
                                            </option>
                                        ))}
                                    </select>
                                    {errors.bank_code && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.bank_code}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="bank_account_number"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Nomor Rekening
                                    </label>
                                    <input
                                        id="bank_account_number"
                                        type="text"
                                        value={data.bank_account_number}
                                        onChange={(e) =>
                                            setData(
                                                'bank_account_number',
                                                e.target.value
                                            )
                                        }
                                        required
                                        placeholder="Contoh: 7770123456"
                                        className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.bank_account_number && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.bank_account_number}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label
                                    htmlFor="bank_account_holder"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nama Pemilik Rekening (Sesuai KTP)
                                </label>
                                <input
                                    id="bank_account_holder"
                                    type="text"
                                    value={data.bank_account_holder}
                                    onChange={(e) =>
                                        setData(
                                            'bank_account_holder',
                                            e.target.value
                                        )
                                    }
                                    required
                                    placeholder="Nama lengkap pemilik rekening"
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.bank_account_holder && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.bank_account_holder}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div className="h-px w-full bg-[#E5E7EB]" />

                        {/* Section 2: Land & Hub Profile */}
                        <div className="space-y-4">
                            <div>
                                <h2 className="text-base font-semibold text-gray-900">
                                    Profil Lahan &amp; Afiliasi Hub
                                </h2>
                                <p className="mt-0.5 text-xs text-gray-500">
                                    Data lahan membantu pembeli B2B menilai
                                    kapasitas suplai komoditas Anda.
                                </p>
                            </div>

                            <div>
                                <div className="flex items-center justify-between">
                                    <label
                                        htmlFor="gapoktan_hub_id"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Mitra Hub Gapoktan
                                    </label>
                                    {farmerProfile && (
                                        <span className="px-2 py-0.5 bg-[#F9FAFB] border border-[#E5E7EB] rounded text-[11px] font-medium text-gray-600">
                                            Terkunci Sesuai Wilayah
                                        </span>
                                    )}
                                </div>

                                <button type="button" onClick={useCurrentLocation} className="mt-2 inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                                    <LocateFixed className="h-3.5 w-3.5" /> Gunakan Lokasi Saat Ini
                                </button>
                                {locationError && <p className="mt-1 text-xs text-amber-700">{locationError}</p>}

                                {farmerProfile ? (
                                    <div className="mt-1.5 relative">
                                        <input
                                            type="text"
                                            readOnly
                                            value={farmerProfile.hub_name}
                                            className="w-full h-10 px-3 pr-10 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg text-sm text-gray-700 cursor-not-allowed"
                                        />
                                        <Lock className="w-4 h-4 text-gray-400 absolute right-3 top-1/2 -translate-y-1/2" />
                                        <p className="mt-1 text-xs text-gray-500">
                                            {farmerProfile.hub_address}{selectedHubDistance !== null ? ` · ±${selectedHubDistance.toFixed(1)} km` : ''}
                                        </p>
                                    </div>
                                ) : (
                                    <select
                                        id="gapoktan_hub_id"
                                        value={data.gapoktan_hub_id}
                                        onChange={(e) =>
                                            setData(
                                                'gapoktan_hub_id',
                                                e.target.value
                                            )
                                        }
                                        required
                                        className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                    >
                                        {hubs.map((hub) => (
                                            <option key={hub.id} value={hub.id}>
                                                {hub.hub_name} — {hub.address_text}{getDistance(hub.latitude, hub.longitude) !== null ? ` · ±${getDistance(hub.latitude, hub.longitude)?.toFixed(1)} km` : ''}
                                            </option>
                                        ))}
                                    </select>
                                )}
                                {!farmerProfile && selectedHub && (
                                    <p className="mt-1 text-xs text-gray-500">
                                        {selectedHub.address_text}{selectedHubDistance !== null ? ` · ±${selectedHubDistance.toFixed(1)} km` : ''}
                                    </p>
                                )}
                                {errors.gapoktan_hub_id && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.gapoktan_hub_id}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label
                                        htmlFor="land_area_m2"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Luas Lahan Garapan
                                    </label>
                                    <div className="mt-1.5 relative">
                                        <input
                                            id="land_area_m2"
                                            type="number"
                                            min={100}
                                            value={data.land_area_m2}
                                            onChange={(e) =>
                                                setData(
                                                    'land_area_m2',
                                                    Number(e.target.value)
                                                )
                                            }
                                            required
                                            className="w-full h-10 pl-3 pr-12 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-0 top-0 h-10 px-3 bg-[#F9FAFB] border-l border-[#D1D5DB] flex items-center text-xs text-gray-500 rounded-r-lg">
                                            m²
                                        </span>
                                    </div>
                                    {errors.land_area_m2 && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.land_area_m2}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="commodity_specialty"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Spesialisasi Komoditas Utama
                                    </label>
                                    <input
                                        id="commodity_specialty"
                                        type="text"
                                        value={data.commodity_specialty}
                                        onChange={(e) =>
                                            setData(
                                                'commodity_specialty',
                                                e.target.value
                                            )
                                        }
                                        required
                                        placeholder="Contoh: Hortikultura Dataran Tinggi"
                                        className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                    />
                                    {errors.commodity_specialty && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.commodity_specialty}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <div className="pt-4 border-t border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                            <span className="text-xs text-gray-500">
                                {recentlySuccessful
                                    ? 'Perubahan tersimpan.'
                                    : farmerProfile?.updated_at
                                      ? `Terakhir diperbarui: ${new Intl.DateTimeFormat('id-ID', { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(farmerProfile.updated_at))}`
                                      : 'Pastikan data rekening sudah benar sebelum menyimpan.'}
                            </span>

                            <button
                                type="submit"
                                disabled={processing}
                                className="h-10 px-5 rounded-lg bg-[#15803D] hover:bg-[#166534] text-white text-sm font-medium transition-colors disabled:opacity-50 cursor-pointer"
                            >
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Pengaturan'}
                            </button>
                        </div>
                    </form>
                </div>

                {/* Right Assurance Sidebar */}
                <div className="lg:col-span-4 space-y-4">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4">
                        <div className="flex items-center justify-between">
                            <h3 className="text-sm font-semibold text-gray-900">
                                Siklus Pencairan Dana (Payout SLA)
                            </h3>
                            <ShieldCheck className="w-5 h-5 text-[#15803D]" />
                        </div>

                        <div className="space-y-3 text-xs text-gray-600">
                            <div className="flex items-start gap-2">
                                <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                                <span>
                                    Pencairan otomatis maksimal 12 jam setelah
                                    pembeli mengonfirmasi penerimaan barang.
                                </span>
                            </div>
                            <div className="flex items-start gap-2">
                                <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                                <span>
                                    Nol potongan tersembunyi di luar skema
                                    split-pricing yang disepakati.
                                </span>
                            </div>
                            <div className="flex items-start gap-2">
                                <Check className="w-4 h-4 text-[#15803D] shrink-0 mt-0.5" />
                                <span>
                                    Disbursement diproses melalui infrastruktur
                                    pembayaran Xendit.
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
