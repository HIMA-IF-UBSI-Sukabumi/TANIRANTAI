import { Head, Link, router, useForm } from '@inertiajs/react';
import { Plus, Sprout, X } from 'lucide-react';
import { FormEvent, useState } from 'react';
import PriceCalculator from '@/Components/PriceCalculator';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { HarvestListingStatus } from '@/types';

interface ListingItem {
    id: string;
    commodity_name: string;
    estimated_harvest_date: string;
    total_quantity_kg: number;
    remaining_stock_kg: number;
    farmer_price_per_kg: number;
    hub_fee_per_kg: number;
    platform_fee_per_kg: number;
    b2b_price_per_kg: number;
    status: HarvestListingStatus;
}

interface PayoutHistoryItem {
    id: string;
    order_code: string;
    amount: number;
    payout_status: string;
    date: string | null;
}

interface DashboardProps {
    stats: {
        escrow_held_total: number;
        completed_payout_total: number;
        active_listings_count: number;
        total_quota_kg: number;
    };
    bankSummary: {
        bank_code: string;
        bank_account_number: string;
    } | null;
    hubName: string | null;
    listings: ListingItem[];
    payoutHistory: PayoutHistoryItem[];
}

const LISTING_STATUS_BADGE: Record<
    HarvestListingStatus,
    { label: string; className: string }
> = {
    ACTIVE: {
        label: 'ACTIVE',
        className: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
    },
    FULLY_BOOKED: {
        label: 'FULLY_BOOKED',
        className: 'bg-sky-50 text-sky-700 border-sky-200',
    },
    COMPLETED: {
        label: 'COMPLETED',
        className: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
    },
    CANCELLED: {
        label: 'CANCELLED',
        className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    },
};

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateId(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

function isHarvestDatePast(dateString: string): boolean {
    const today = new Date();
    const todayDate = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;

    return dateString < todayDate;
}

function maskAccountNumber(accountNumber: string): string {
    if (accountNumber.length <= 4) {
        return accountNumber;
    }
    return `•••• ${accountNumber.slice(-4)}`;
}

export default function Dashboard({
    stats,
    bankSummary,
    hubName,
    listings,
    payoutHistory,
}: DashboardProps) {
    const [editingListing, setEditingListing] = useState<ListingItem | null>(
        null
    );
    const [cancellingListing, setCancellingListing] =
        useState<ListingItem | null>(null);
    const [cancelling, setCancelling] = useState(false);

    const editForm = useForm({
        commodity_name: '',
        estimated_harvest_date: '',
        total_quantity_kg: 0,
        farmer_price_per_kg: 0,
    });

    const openEditModal = (item: ListingItem) => {
        setEditingListing(item);
        editForm.setData({
            commodity_name: item.commodity_name,
            estimated_harvest_date: item.estimated_harvest_date,
            total_quantity_kg: item.total_quantity_kg,
            farmer_price_per_kg: item.farmer_price_per_kg,
        });
        editForm.clearErrors();
    };

    const submitEdit = (e: FormEvent) => {
        e.preventDefault();
        if (!editingListing) {
            return;
        }
        editForm.put(`/farmer/listings/${editingListing.id}`, {
            preserveScroll: true,
            onSuccess: () => setEditingListing(null),
        });
    };

    const confirmCancel = () => {
        if (!cancellingListing) {
            return;
        }
        setCancelling(true);
        router.post(
            `/farmer/listings/${cancellingListing.id}/cancel`,
            {},
            {
                preserveScroll: true,
                onFinish: () => {
                    setCancelling(false);
                    setCancellingListing(null);
                },
            }
        );
    };

    return (
        <AuthenticatedLayout title="Dashboard & Jadwal Panen">
            <Head title="Dashboard Petani" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* 1. KPI Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col justify-between">
                        <span className="text-xs font-medium text-gray-500">
                            Dana Tertahan di Escrow
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {formatRupiah(stats.escrow_held_total)}
                        </div>
                        <span className="mt-1.5 text-xs text-gray-500">
                            Menunggu panen, QC &amp; konfirmasi terima
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col justify-between">
                        <span className="text-xs font-medium text-gray-500">
                            Total Dana Cair (Completed)
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {formatRupiah(stats.completed_payout_total)}
                        </div>
                        <span className="mt-1.5 text-xs text-gray-500">
                            {bankSummary
                                ? `Transfer ke ${bankSummary.bank_code} ${maskAccountNumber(bankSummary.bank_account_number)}`
                                : 'Rekening pencairan belum diatur'}
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col justify-between">
                        <span className="text-xs font-medium text-gray-500">
                            Jadwal Panen Aktif
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {stats.active_listings_count} Komoditas
                        </div>
                        <span className="mt-1.5 text-xs text-gray-500 tabular-nums">
                            Total kuota aktif{' '}
                            {new Intl.NumberFormat('id-ID').format(
                                stats.total_quota_kg
                            )}{' '}
                            kg{hubName ? ` • ${hubName}` : ''}
                        </span>
                    </div>
                </div>

                {/* 2. Section Header */}
                <div className="flex flex-wrap items-center justify-between gap-4">
                    <div>
                        <h2 className="text-base font-semibold text-gray-900">
                            Daftar Estimasi Panen Saya
                        </h2>
                        <p className="text-xs text-gray-500 mt-0.5">
                            Kelola kuota panen aktif, ubah harga dasar petani, atau
                            batalkan jadwal yang belum dipesan.
                        </p>
                    </div>

                    <Link
                        href="/farmer/listings/create"
                        className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-sm font-medium text-white transition-colors"
                    >
                        <Plus className="w-4 h-4" />
                        Buat Jadwal Panen
                    </Link>
                </div>

                {/* 3. Harvest Listings Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {listings.length === 0 ? (
                        <div className="p-10 text-center">
                            <Sprout className="w-8 h-8 text-[#15803D] mx-auto" />
                            <h3 className="mt-3 text-sm font-semibold text-gray-900">
                                Belum Ada Jadwal Estimasi Panen
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">
                                Publikasikan jadwal panen pertama Anda agar pembeli B2B
                                dapat melakukan pre-order.
                            </p>
                            <Link
                                href="/farmer/listings/create"
                                className="mt-4 inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-xs font-medium text-white"
                            >
                                <Plus className="w-3.5 h-3.5" />
                                Buat Jadwal Panen
                            </Link>
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Est. Panen
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kuota Terpesan
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Harga Petani
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Harga B2B
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Status
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {listings.map((item) => {
                                        const bookedKg = Math.max(
                                            0,
                                            item.total_quantity_kg -
                                                item.remaining_stock_kg
                                        );
                                        const badge =
                                            LISTING_STATUS_BADGE[item.status];
                                        const isExpired = isHarvestDatePast(
                                            item.estimated_harvest_date
                                        );

                                        return (
                                            <tr
                                                key={item.id}
                                                className="hover:bg-[#F9FAFB] transition-colors"
                                            >
                                                <td className="py-4 px-5 text-sm font-medium text-gray-900 whitespace-nowrap">
                                                    {item.commodity_name}
                                                </td>
                                                <td className="py-4 px-4 text-sm text-gray-600 whitespace-nowrap tabular-nums">
                                                    {formatDateId(
                                                        item.estimated_harvest_date
                                                    )}
                                                </td>
                                                <td className="py-4 px-4 text-sm text-gray-900 whitespace-nowrap tabular-nums">
                                                    {bookedKg} /{' '}
                                                    {item.total_quantity_kg} kg
                                                </td>
                                                <td className="py-4 px-4 text-sm text-gray-900 whitespace-nowrap tabular-nums">
                                                    {formatRupiah(
                                                        item.farmer_price_per_kg
                                                    )}
                                                    /kg
                                                </td>
                                                <td className="py-4 px-4 text-sm font-medium text-[#15803D] whitespace-nowrap tabular-nums">
                                                    {formatRupiah(
                                                        item.b2b_price_per_kg
                                                    )}
                                                    /kg
                                                </td>
                                                <td className="py-4 px-4 whitespace-nowrap">
                                                    <span
                                                        className={`inline-flex items-center px-2.5 py-0.5 rounded-full border text-[11px] font-medium ${badge.className}`}
                                                    >
                                                        {isExpired
                                                            ? 'Lewat Jadwal'
                                                            : badge.label}
                                                    </span>
                                                </td>
                                                <td className="py-4 px-5 whitespace-nowrap text-right">
                                                    {item.status === 'ACTIVE' &&
                                                    !isExpired ? (
                                                        <div className="inline-flex items-center gap-3">
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    openEditModal(
                                                                        item
                                                                    )
                                                                }
                                                                className="text-xs font-medium text-[#15803D] hover:underline cursor-pointer"
                                                            >
                                                                Edit
                                                            </button>
                                                            <button
                                                                type="button"
                                                                onClick={() =>
                                                                    setCancellingListing(
                                                                        item
                                                                    )
                                                                }
                                                                className="text-xs font-medium text-[#B91C1C] hover:underline cursor-pointer"
                                                            >
                                                                Batalkan
                                                            </button>
                                                        </div>
                                                    ) : (
                                                        <span className="text-xs text-gray-400">
                                                            —
                                                        </span>
                                                    )}
                                                </td>
                                            </tr>
                                        );
                                    })}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            <section className="max-w-[1080px] mx-auto bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                <div className="px-5 py-4 border-b border-[#E5E7EB]">
                    <h2 className="text-base font-semibold text-gray-900">
                        Riwayat Payout / Pencairan Dana
                    </h2>
                </div>
                {payoutHistory.length === 0 ? (
                    <p className="px-5 py-8 text-center text-sm text-gray-500">
                        Belum ada riwayat pencairan dana.
                    </p>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="w-full text-left">
                            <thead className="bg-[#F9FAFB] text-xs text-gray-500">
                                <tr>
                                    <th className="px-5 py-3 font-medium">Kode Order</th>
                                    <th className="px-5 py-3 font-medium">Nominal</th>
                                    <th className="px-5 py-3 font-medium">Status</th>
                                    <th className="px-5 py-3 font-medium">Tanggal</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB]">
                                {payoutHistory.map((payout) => (
                                    <tr key={payout.id}>
                                        <td className="px-5 py-3 text-sm font-mono text-gray-900">
                                            {payout.order_code}
                                        </td>
                                        <td className="px-5 py-3 text-sm font-semibold text-gray-900 tabular-nums">
                                            {formatRupiah(payout.amount)}
                                        </td>
                                        <td className="px-5 py-3 text-sm text-gray-700">
                                            {payout.payout_status.replaceAll('_', ' ')}
                                        </td>
                                        <td className="px-5 py-3 text-sm text-gray-600">
                                            {payout.date ? formatDateId(payout.date) : '—'}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
                <div className="border-t border-[#E5E7EB] px-5 py-3 text-right">
                    <Link
                        href="/farmer/payouts"
                        className="text-sm font-medium text-[#15803D] hover:underline"
                    >
                        Lihat semua riwayat payout
                    </Link>
                </div>
            </section>

            {/* Edit Listing Modal */}
            {editingListing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-xl bg-white border border-[#E5E7EB] rounded-xl p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">
                                    Edit Jadwal Panen
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Perbarui estimasi tanggal, kuota, atau harga dasar
                                    petani.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setEditingListing(null)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form onSubmit={submitEdit} className="mt-5 space-y-4">
                            <div>
                                <label className="block text-xs font-medium text-gray-700">
                                    Nama Komoditas &amp; Varietas
                                </label>
                                <input
                                    type="text"
                                    value={editForm.data.commodity_name}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'commodity_name',
                                            e.target.value
                                        )
                                    }
                                    required
                                    className="mt-1 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none"
                                />
                                {editForm.errors.commodity_name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {editForm.errors.commodity_name}
                                    </p>
                                )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-medium text-gray-700">
                                        Est. Tanggal Panen
                                    </label>
                                    <input
                                        type="date"
                                        value={
                                            editForm.data.estimated_harvest_date
                                        }
                                        onChange={(e) =>
                                            editForm.setData(
                                                'estimated_harvest_date',
                                                e.target.value
                                            )
                                        }
                                        required
                                        className="mt-1 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {editForm.errors.estimated_harvest_date && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {
                                                editForm.errors
                                                    .estimated_harvest_date
                                            }
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="block text-xs font-medium text-gray-700">
                                        Total Kuota (kg)
                                    </label>
                                    <input
                                        type="number"
                                        min={10}
                                        step="1"
                                        value={editForm.data.total_quantity_kg}
                                        onChange={(e) =>
                                            editForm.setData(
                                                'total_quantity_kg',
                                                Number(e.target.value)
                                            )
                                        }
                                        required
                                        className="mt-1 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {editForm.errors.total_quantity_kg && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {editForm.errors.total_quantity_kg}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="block text-xs font-medium text-gray-700">
                                    Harga Dasar Petani (Rp / kg)
                                </label>
                                <input
                                    type="number"
                                    min={500}
                                    step="100"
                                    value={editForm.data.farmer_price_per_kg}
                                    onChange={(e) =>
                                        editForm.setData(
                                            'farmer_price_per_kg',
                                            Number(e.target.value)
                                        )
                                    }
                                    required
                                    className="mt-1 block w-full h-10 px-3 text-sm font-semibold bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                />
                                {editForm.errors.farmer_price_per_kg && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {editForm.errors.farmer_price_per_kg}
                                    </p>
                                )}
                            </div>

                            <PriceCalculator
                                farmerPricePerKg={
                                    editForm.data.farmer_price_per_kg
                                }
                                quantityKg={editForm.data.total_quantity_kg}
                                showEscrowNotice={false}
                            />

                            <div className="flex items-center justify-end gap-2.5 pt-2">
                                <button
                                    type="button"
                                    onClick={() => setEditingListing(null)}
                                    className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    disabled={editForm.processing}
                                    className="rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                                >
                                    {editForm.processing
                                        ? 'Menyimpan...'
                                        : 'Simpan Perubahan'}
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}

            {/* Cancel Confirmation Modal */}
            {cancellingListing && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6">
                        <h3 className="text-base font-semibold text-gray-900">
                            Batalkan Jadwal Panen?
                        </h3>
                        <p className="mt-2 text-sm text-gray-600">
                            Jadwal panen{' '}
                            <span className="font-semibold text-gray-900">
                                {cancellingListing.commodity_name}
                            </span>{' '}
                            akan dinonaktifkan dari katalog B2B. Tindakan ini
                            tidak dapat dibatalkan jika tidak ada pre-order
                            aktif.
                        </p>

                        <div className="mt-6 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setCancellingListing(null)}
                                className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Kembali
                            </button>
                            <button
                                type="button"
                                disabled={cancelling}
                                onClick={confirmCancel}
                                className="rounded-md bg-[#B91C1C] hover:bg-red-800 px-4 py-2 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                            >
                                {cancelling
                                    ? 'Membatalkan...'
                                    : 'Ya, Batalkan Jadwal'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
