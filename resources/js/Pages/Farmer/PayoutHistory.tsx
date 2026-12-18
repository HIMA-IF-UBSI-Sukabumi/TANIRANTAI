import { Head, Link } from '@inertiajs/react';
import { ArrowLeft } from 'lucide-react';
import { Fragment, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PayoutStatus } from '@/types';

interface FarmerPayoutItem {
    id: string;
    order_code: string;
    amount: number;
    gross_amount: number;
    refund_deduction: number;
    dispute_reason: string | null;
    dispute_note: string | null;
    payout_status: PayoutStatus;
    bank_label: string;
    xendit_disbursement_id: string | null;
    date: string | null;
}

interface PayoutPaginator {
    data: FarmerPayoutItem[];
    current_page: number;
    last_page: number;
    prev_page_url: string | null;
    next_page_url: string | null;
    total: number;
}

interface PayoutHistoryProps {
    payouts: PayoutPaginator;
}

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateTime(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export default function PayoutHistory({ payouts }: PayoutHistoryProps) {
    const [expandedPayoutId, setExpandedPayoutId] = useState<string | null>(null);

    return (
        <AuthenticatedLayout title="Riwayat Payout / Pencairan Dana">
            <Head title="Riwayat Payout" />

            <div className="mx-auto max-w-[1080px] space-y-5">
                <Link
                    href="/farmer/dashboard"
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
                >
                    <ArrowLeft className="h-3.5 w-3.5" />
                    Kembali ke Dashboard
                </Link>

                <section className="overflow-hidden rounded-lg border border-[#E5E7EB] bg-white">
                    <div className="border-b border-[#E5E7EB] px-5 py-4">
                        <h2 className="text-base font-semibold text-gray-900">
                            Riwayat Payout / Pencairan Dana
                        </h2>
                        <p className="mt-1 text-xs text-gray-500">
                            {payouts.total} catatan payout
                        </p>
                    </div>

                    {payouts.data.length === 0 ? (
                        <p className="px-5 py-10 text-center text-sm text-gray-500">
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
                                        <th className="px-5 py-3 font-medium">Detail</th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {payouts.data.map((payout) => (
                                        <Fragment key={payout.id}>
                                        <tr key={payout.id}>
                                            <td className="px-5 py-3 font-mono text-sm text-gray-900">
                                                {payout.order_code}
                                            </td>
                                            <td className="px-5 py-3 text-sm font-semibold text-gray-900 tabular-nums">
                                                {formatRupiah(payout.amount)}
                                            </td>
                                            <td className="px-5 py-3">
                                                <StatusBadge
                                                    status={payout.payout_status}
                                                    variant="payout"
                                                />
                                            </td>
                                            <td className="px-5 py-3 text-sm text-gray-600">
                                                {payout.date ? formatDateTime(payout.date) : '—'}
                                            </td>
                                            <td className="px-5 py-3">
                                                <button type="button" onClick={() => setExpandedPayoutId(expandedPayoutId === payout.id ? null : payout.id)} className="text-xs font-medium text-[#15803D] hover:underline">
                                                    {expandedPayoutId === payout.id ? 'Tutup Detail' : 'Lihat Detail'}
                                                </button>
                                            </td>
                                        </tr>
                                        {expandedPayoutId === payout.id && (
                                            <tr key={`${payout.id}-detail`}>
                                                <td colSpan={5} className="bg-[#F9FAFB] px-5 py-4">
                                                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                                                        <div><span className="text-gray-500">Nominal bruto</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(payout.gross_amount)}</p></div>
                                                        <div><span className="text-gray-500">Potongan refund</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(payout.refund_deduction)}</p></div>
                                                        <div><span className="text-gray-500">Nominal bersih</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(payout.amount)}</p></div>
                                                        <div><span className="text-gray-500">Status payout</span><p className="mt-1 font-semibold text-gray-900">{payout.payout_status}</p></div>
                                                        <div><span className="text-gray-500">Rekening tujuan</span><p className="mt-1 font-semibold text-gray-900">{payout.bank_label}</p></div>
                                                        <div><span className="text-gray-500">ID Xendit</span><p className="mt-1 break-all font-mono text-gray-900">{payout.xendit_disbursement_id ?? '—'}</p></div>
                                                        <div><span className="text-gray-500">Waktu</span><p className="mt-1 font-semibold text-gray-900">{payout.date ? formatDateTime(payout.date) : 'Menunggu pencairan'}</p></div>
                                                        {payout.refund_deduction > 0 && <div className="sm:col-span-2"><span className="text-gray-500">Alasan / catatan sengketa{payout.dispute_reason ? ` (${payout.dispute_reason})` : ''}</span><p className="mt-1 text-gray-900">{payout.dispute_note ?? 'Refund dispute diterapkan pada alokasi payout.'}</p></div>}
                                                    </div>
                                                </td>
                                            </tr>
                                        )}
                                        </Fragment>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    {payouts.last_page > 1 && (
                        <nav
                            aria-label="Navigasi halaman payout"
                            className="flex items-center justify-between border-t border-[#E5E7EB] px-5 py-3"
                        >
                            {payouts.prev_page_url ? (
                                <Link
                                    href={payouts.prev_page_url}
                                    className="text-sm font-medium text-[#15803D] hover:underline"
                                >
                                    Sebelumnya
                                </Link>
                            ) : (
                                <span className="text-sm text-gray-400">Sebelumnya</span>
                            )}
                            <span className="text-xs text-gray-500">
                                Halaman {payouts.current_page} dari {payouts.last_page}
                            </span>
                            {payouts.next_page_url ? (
                                <Link
                                    href={payouts.next_page_url}
                                    className="text-sm font-medium text-[#15803D] hover:underline"
                                >
                                    Berikutnya
                                </Link>
                            ) : (
                                <span className="text-sm text-gray-400">Berikutnya</span>
                            )}
                        </nav>
                    )}
                </section>
            </div>
        </AuthenticatedLayout>
    );
}
