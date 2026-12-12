import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, Lock } from 'lucide-react';
import { FormEvent } from 'react';
import PriceCalculator from '@/Components/PriceCalculator';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface CreateListingProps {
    farmerProfile: {
        id: string;
        gapoktan_hub_id: string;
        hub_name: string;
        hub_verified: boolean;
        land_area_m2: number;
        commodity_specialty: string;
    } | null;
}

export default function CreateListing({ farmerProfile }: CreateListingProps) {
    const { data, setData, post, processing, errors } = useForm({
        commodity_name: '',
        estimated_harvest_date: '',
        total_quantity_kg: 500,
        farmer_price_per_kg: 12000,
    });

    const submit = (e: FormEvent) => {
        e.preventDefault();
        post('/farmer/listings');
    };

    return (
        <AuthenticatedLayout title="Buat Jadwal Estimasi Panen">
            <Head title="Buat Listing Panen" />

            <div className="max-w-[720px] mx-auto space-y-6">
                <div>
                    <Link
                        href="/farmer/dashboard"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Dashboard &amp; Panen
                    </Link>

                    <h2 className="mt-3 text-xl font-semibold text-gray-900 tracking-tight">
                        Publikasikan Jadwal Estimasi Panen Baru
                    </h2>
                    <p className="mt-1 text-sm text-gray-500">
                        Tentukan varietas komoditas, target tanggal panen, kuota,
                        serta harga bersih petani untuk dibuka ke pembeli B2B.
                    </p>
                </div>

                {!farmerProfile && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-center justify-between gap-4">
                        <span>
                            Anda belum melengkapi profil lahan dan rekening
                            pencairan Xendit. Lengkapi terlebih dahulu sebelum
                            membuat jadwal panen.
                        </span>
                        <Link
                            href="/farmer/payout-account"
                            className="shrink-0 rounded-md bg-[#15803D] px-3 py-1.5 font-medium text-white hover:bg-[#166534]"
                        >
                            Lengkapi Profil
                        </Link>
                    </div>
                )}

                <div className="bg-white border border-[#E5E7EB] rounded-lg p-6">
                    <form onSubmit={submit} className="space-y-5">
                        <div>
                            <label
                                htmlFor="commodity_name"
                                className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                            >
                                Nama Komoditas &amp; Varietas
                            </label>
                            <input
                                id="commodity_name"
                                type="text"
                                value={data.commodity_name}
                                onChange={(e) =>
                                    setData('commodity_name', e.target.value)
                                }
                                required
                                placeholder="Contoh: Cabai Merah Keriting, Tomat Servo, Buncis Kenya"
                                className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                            />
                            <p className="mt-1 text-[11px] text-gray-500">
                                Gunakan nama varietas spesifik untuk memudahkan
                                kurasi mutu oleh tim QC Gapoktan.
                            </p>
                            {errors.commodity_name && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.commodity_name}
                                </p>
                            )}
                        </div>

                        <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-gray-700">
                                Mitra Hub Gapoktan Penyalur
                            </label>
                            <div className="mt-1.5 relative">
                                <input
                                    type="text"
                                    readOnly
                                    value={
                                        farmerProfile
                                            ? `${farmerProfile.hub_name}${farmerProfile.hub_verified ? ' (Terverifikasi)' : ''}`
                                            : 'Belum terhubung ke Hub Gapoktan'
                                    }
                                    className="w-full h-10 px-3 pr-44 text-sm text-gray-700 bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg cursor-not-allowed font-medium"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 inline-flex items-center gap-1 text-xs text-[#15803D] font-medium">
                                    {farmerProfile ? (
                                        <>
                                            <CheckCircle2 className="w-3.5 h-3.5" />
                                            Terkunci Sesuai Wilayah
                                        </>
                                    ) : (
                                        <>
                                            <Lock className="w-3.5 h-3.5 text-gray-400" />
                                            Belum Diatur
                                        </>
                                    )}
                                </span>
                            </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="estimated_harvest_date"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                                >
                                    Estimasi Tanggal Panen
                                </label>
                                <input
                                    id="estimated_harvest_date"
                                    type="date"
                                    value={data.estimated_harvest_date}
                                    onChange={(e) =>
                                        setData(
                                            'estimated_harvest_date',
                                            e.target.value
                                        )
                                    }
                                    required
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                />
                                {errors.estimated_harvest_date && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.estimated_harvest_date}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="total_quantity_kg"
                                    className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                                >
                                    Estimasi Kuota Panen (kg)
                                </label>
                                <div className="mt-1.5 relative">
                                    <input
                                        id="total_quantity_kg"
                                        type="number"
                                        min={10}
                                        step="1"
                                        value={data.total_quantity_kg}
                                        onChange={(e) =>
                                            setData(
                                                'total_quantity_kg',
                                                Number(e.target.value)
                                            )
                                        }
                                        required
                                        className="block w-full h-10 pl-3 pr-10 text-sm font-semibold bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                        kg
                                    </span>
                                </div>
                                {errors.total_quantity_kg && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.total_quantity_kg}
                                    </p>
                                )}
                            </div>
                        </div>

                        <div>
                            <label
                                htmlFor="farmer_price_per_kg"
                                className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                            >
                                Harga Dasar Bersih Petani (Rp / kg)
                            </label>
                            <div className="mt-1.5 relative">
                                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500">
                                    Rp
                                </span>
                                <input
                                    id="farmer_price_per_kg"
                                    type="number"
                                    min={500}
                                    step="100"
                                    value={data.farmer_price_per_kg}
                                    onChange={(e) =>
                                        setData(
                                            'farmer_price_per_kg',
                                            Number(e.target.value)
                                        )
                                    }
                                    required
                                    className="block w-full h-10 pl-9 pr-12 text-sm font-semibold bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                />
                                <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                    / kg
                                </span>
                            </div>
                            <p className="mt-1 text-[11px] text-gray-500">
                                Uang bersih yang Anda terima langsung ke rekening
                                setelah barang lolos QC dan diterima pembeli.
                            </p>
                            {errors.farmer_price_per_kg && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.farmer_price_per_kg}
                                </p>
                            )}
                        </div>

                        {/* Live Split-Pricing Preview */}
                        <PriceCalculator
                            farmerPricePerKg={data.farmer_price_per_kg}
                            quantityKg={data.total_quantity_kg}
                            showTotalEstimate={true}
                            showEscrowNotice={true}
                        />

                        <div className="pt-2 flex items-center justify-end gap-3">
                            <Link
                                href="/farmer/dashboard"
                                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-sm font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing || !farmerProfile}
                                className="rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-sm font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                {processing
                                    ? 'Mempublikasikan...'
                                    : 'Publikasikan Jadwal Panen'}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
