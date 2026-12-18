import { Head, useForm } from '@inertiajs/react';
import { CheckCircle2, MapPin, ShieldAlert } from 'lucide-react';
import { FormEvent, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface HubProfileData {
    hub_name: string;
    leader_name: string;
    address_text: string;
    latitude: number | string | null;
    longitude: number | string | null;
    bank_code: string;
    bank_account_number: string;
    bank_account_holder: string;
    is_verified: boolean;
    verification_status: 'pending' | 'approved' | 'rejected';
    verification_note: string | null;
}

interface HubProfileProps {
    hub: HubProfileData | null;
}

const BANK_OPTIONS = ['BCA', 'BRI', 'BNI', 'MANDIRI', 'BSI', 'CIMB'];

export default function HubProfile({ hub }: HubProfileProps) {
    const [locationError, setLocationError] = useState('');
    const { data, setData, put, processing, errors } = useForm({
        hub_name: hub?.hub_name ?? '',
        leader_name: hub?.leader_name ?? '',
        address_text: hub?.address_text ?? '',
        latitude: hub?.latitude?.toString() ?? '',
        longitude: hub?.longitude?.toString() ?? '',
        bank_code: hub?.bank_code ?? 'BCA',
        bank_account_number: hub?.bank_account_number ?? '',
        bank_account_holder: hub?.bank_account_holder ?? '',
    });

    const submit = (event: FormEvent) => {
        event.preventDefault();
        put('/gapoktan/profile', { preserveScroll: true });
    };

    const useCurrentLocation = () => {
        setLocationError('');

        if (!navigator.geolocation) {
            setLocationError('Browser tidak mendukung pengambilan lokasi.');
            return;
        }

        navigator.geolocation.getCurrentPosition(
            ({ coords }) => {
                setData({
                    ...data,
                    latitude: coords.latitude.toFixed(8),
                    longitude: coords.longitude.toFixed(8),
                });
            },
            () => setLocationError('Lokasi tidak dapat diambil. Periksa izin lokasi browser.'),
            { enableHighAccuracy: true, timeout: 10000 }
        );
    };

    return (
        <AuthenticatedLayout title="Profil Hub Gapoktan">
            <Head title="Profil Hub" />

            <div className="mx-auto max-w-[760px] space-y-5">
                {!hub ? (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        Lengkapi profil Hub Anda untuk mengajukan verifikasi Admin.
                    </p>
                ) : hub.verification_status === 'pending' ? (
                    <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                        Menunggu Verifikasi Admin — Fitur operasional akan terbuka setelah disetujui.
                    </p>
                ) : hub.verification_status === 'rejected' ? (
                    <p className="rounded-md border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-900">
                        Pengajuan Ditolak — {hub.verification_note ?? 'Admin belum memberikan catatan.'} Perbaiki data dan simpan ulang untuk mengajukan kembali.
                    </p>
                ) : (
                    <p className="inline-flex items-center gap-1.5 rounded-full border border-[#A7F3D0] bg-[#ECFDF5] px-3 py-1.5 text-sm font-medium text-[#15803D]">
                        <CheckCircle2 className="h-4 w-4" /> Hub Terverifikasi
                    </p>
                )}

                <section className="rounded-lg border border-[#E5E7EB] bg-white p-5">
                    <h2 className="text-base font-semibold text-gray-900">
                        {hub ? data.hub_name : 'Pendaftaran Profil Hub'}
                    </h2>
                    {hub && (
                        <p className="mt-1 text-sm text-gray-600">
                            Pengurus: {data.leader_name}
                        </p>
                    )}
                </section>

                <form
                            onSubmit={submit}
                            className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-5"
                        >
                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <label htmlFor="hub_name" className="block text-xs font-medium text-gray-700">Nama Hub</label>
                                    <input id="hub_name" value={data.hub_name} onChange={(event) => setData('hub_name', event.target.value)} required maxLength={255} className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none" />
                                    {errors.hub_name && <p className="mt-1 text-xs text-red-600">{errors.hub_name}</p>}
                                </div>
                                <div>
                                    <label htmlFor="leader_name" className="block text-xs font-medium text-gray-700">Nama Pengurus</label>
                                    <input id="leader_name" value={data.leader_name} onChange={(event) => setData('leader_name', event.target.value)} required maxLength={255} className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none" />
                                    {errors.leader_name && <p className="mt-1 text-xs text-red-600">{errors.leader_name}</p>}
                                </div>
                            </div>
                            <div>
                                <label
                                    htmlFor="address_text"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Alamat Hub
                                </label>
                                <textarea
                                    id="address_text"
                                    value={data.address_text}
                                    onChange={(event) =>
                                        setData('address_text', event.target.value)
                                    }
                                    required
                                    rows={3}
                                    className="mt-1.5 block w-full rounded-lg border border-[#D1D5DB] px-3 py-2 text-sm focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.address_text && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.address_text}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-3">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <h3 className="text-xs font-medium text-gray-700">Koordinat Lokasi Hub (opsional)</h3>
                                    <button type="button" onClick={useCurrentLocation} className="inline-flex items-center gap-1.5 rounded-md border border-[#D1D5DB] px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
                                        <MapPin className="h-3.5 w-3.5" /> Ambil Lokasi Saat Ini
                                    </button>
                                </div>
                                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                    <div>
                                        <label htmlFor="latitude" className="block text-xs text-gray-600">Latitude</label>
                                        <input id="latitude" type="number" step="any" min={-90} max={90} value={data.latitude} onChange={(event) => setData('latitude', event.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm" />
                                        {errors.latitude && <p className="mt-1 text-xs text-red-600">{errors.latitude}</p>}
                                    </div>
                                    <div>
                                        <label htmlFor="longitude" className="block text-xs text-gray-600">Longitude</label>
                                        <input id="longitude" type="number" step="any" min={-180} max={180} value={data.longitude} onChange={(event) => setData('longitude', event.target.value)} className="mt-1 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm" />
                                        {errors.longitude && <p className="mt-1 text-xs text-red-600">{errors.longitude}</p>}
                                    </div>
                                </div>
                                {locationError && <p className="text-xs text-amber-700">{locationError}</p>}
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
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
                                        onChange={(event) =>
                                            setData('bank_code', event.target.value)
                                        }
                                        className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] bg-white px-3 text-sm focus:border-[#15803D] focus:outline-none"
                                    >
                                        {BANK_OPTIONS.map((bank) => (
                                            <option key={bank} value={bank}>
                                                {bank}
                                            </option>
                                        ))}
                                    </select>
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
                                        value={data.bank_account_number}
                                        onChange={(event) =>
                                            setData(
                                                'bank_account_number',
                                                event.target.value
                                            )
                                        }
                                        required
                                        className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none"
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
                                    Nama Pemilik Rekening
                                </label>
                                <input
                                    id="bank_account_holder"
                                    value={data.bank_account_holder}
                                    onChange={(event) =>
                                        setData(
                                            'bank_account_holder',
                                            event.target.value
                                        )
                                    }
                                    required
                                    className="mt-1.5 block h-10 w-full rounded-lg border border-[#D1D5DB] px-3 text-sm focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.bank_account_holder && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.bank_account_holder}
                                    </p>
                                )}
                            </div>

                            <div className="flex justify-end border-t border-[#E5E7EB] pt-4">
                                <button
                                    type="submit"
                                    disabled={processing}
                                    className="rounded-md bg-[#15803D] px-4 py-2 text-sm font-medium text-white hover:bg-[#166534] disabled:opacity-50"
                                >
                                    {processing ? 'Menyimpan...' : 'Simpan Profil Hub'}
                                </button>
                            </div>
                </form>
            </div>
        </AuthenticatedLayout>
    );
}
