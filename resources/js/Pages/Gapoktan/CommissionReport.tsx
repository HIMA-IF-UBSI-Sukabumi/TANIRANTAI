import { Head } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import { Fragment, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PayoutStatus } from '@/types';

export interface CommissionPayoutItem {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    amount: number;
    gross_amount: number;
    refund_deduction: number;
    dispute_reason: string | null;
    dispute_note: string | null;
    payout_status: PayoutStatus;
    bank_label: string;
    xendit_disbursement_id: string | null;
    disbursed_at: string | null;
}

interface CommissionReportProps {
    summary: {
        hub_name: string;
        completed_commission: number;
        held_commission: number;
        dispute_rate: number;
        bank_code: string;
        bank_account_number: string;
    };
    payouts: CommissionPayoutItem[];
}

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateTimeId(dateString: string | null): string {
    if (!dateString) {
        return 'Menunggu Selesai';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export default function CommissionReport({
    summary,
    payouts,
}: CommissionReportProps) {
    const activeSummary = summary;
    const payoutList = payouts;
    const isHealthyDisputeRate = activeSummary.dispute_rate < 2.0;
    const [expandedPayoutId, setExpandedPayoutId] = useState<string | null>(null);

    return (
        <AuthenticatedLayout title="Laporan Komisi Hub (10%)">
            <Head title="Laporan Komisi Hub" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* 1. KPI Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Total Komisi Hub Cair (10%)
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {formatRupiah(activeSummary.completed_commission)}
                        </div>
                        <span className="mt-1.5 block text-xs text-gray-500">
                            Rekening {activeSummary.bank_code} •{' '}
                            {activeSummary.bank_account_number}
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Komisi Tertahan di Escrow
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {formatRupiah(activeSummary.held_commission)}
                        </div>
                        <span className="mt-1.5 block text-xs text-gray-500">
                            Cair otomatis setelah transaksi COMPLETED
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <div className="flex items-center justify-between">
                            <span className="text-xs font-medium text-gray-500">
                                Indikator Dispute Rate Hub
                            </span>
                            <span
                                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                    isHealthyDisputeRate
                                        ? 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]'
                                        : 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]'
                                }`}
                            >
                                {isHealthyDisputeRate
                                    ? 'Sehat (< 2%)'
                                    : 'Perlu Evaluasi'}
                            </span>
                        </div>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {activeSummary.dispute_rate.toFixed(2)}%
                        </div>
                        <span className="mt-1.5 block text-xs text-gray-500">
                            {activeSummary.hub_name}
                        </span>
                    </div>
                </div>

                {/* 2. Payout History Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    <div className="p-4 sm:px-6 border-b border-[#E5E7EB] flex items-center justify-between">
                        <div>
                            <h2 className="text-sm font-semibold text-gray-900">
                                Histori Pencairan Komisi QC &amp; Logistik (10%)
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Rincian split payout komisi Gapoktan Hub dari
                                ledger escrow Xendit.
                            </p>
                        </div>
                        <ShieldCheck className="w-5 h-5 text-[#15803D] shrink-0" />
                    </div>

                    {payoutList.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Belum ada histori pencairan komisi hub.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Waktu Pencairan
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kode Order
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Komisi Hub (10%)
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            ID Disbursement
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Detail
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {payoutList.map((row) => (
                                        <Fragment key={row.id}>
                                        <tr
                                            key={row.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-3.5 px-5 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                                                {formatDateTimeId(
                                                    row.disbursed_at
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                                {row.order_code}
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-gray-900 whitespace-nowrap">
                                                <span className="font-medium">
                                                    {row.commodity_name}
                                                </span>{' '}
                                                <span className="text-gray-500">
                                                    ({row.quantity_kg} kg)
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right text-xs font-semibold text-[#15803D] whitespace-nowrap tabular-nums">
                                                {formatRupiah(row.amount)}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="font-mono text-[11px] text-gray-700 bg-[#F3F4F6] px-2 py-0.5 rounded border border-[#E5E7EB]">
                                                    {row.xendit_disbursement_id ??
                                                        '—'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-5 text-center whitespace-nowrap">
                                                <StatusBadge
                                                    status={row.payout_status}
                                                    variant="payout"
                                                />
                                            </td>
                                            <td className="py-3.5 px-5 text-center whitespace-nowrap">
                                                <button type="button" onClick={() => setExpandedPayoutId(expandedPayoutId === row.id ? null : row.id)} className="text-xs font-medium text-[#15803D] hover:underline">
                                                    {expandedPayoutId === row.id ? 'Tutup Detail' : 'Lihat Detail'}
                                                </button>
                                            </td>
                                        </tr>
                                        {expandedPayoutId === row.id && (
                                            <tr key={`${row.id}-detail`}>
                                                <td colSpan={7} className="bg-[#F9FAFB] px-5 py-4">
                                                    <div className="grid grid-cols-1 gap-3 text-xs sm:grid-cols-2 lg:grid-cols-3">
                                                        <div><span className="text-gray-500">Nominal bruto</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(row.gross_amount)}</p></div>
                                                        <div><span className="text-gray-500">Potongan refund</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(row.refund_deduction)}</p></div>
                                                        <div><span className="text-gray-500">Nominal bersih</span><p className="mt-1 font-semibold text-gray-900">{formatRupiah(row.amount)}</p></div>
                                                        <div><span className="text-gray-500">Status payout</span><p className="mt-1 font-semibold text-gray-900">{row.payout_status}</p></div>
                                                        <div><span className="text-gray-500">Rekening tujuan</span><p className="mt-1 font-semibold text-gray-900">{row.bank_label}</p></div>
                                                        <div><span className="text-gray-500">ID Xendit</span><p className="mt-1 break-all font-mono text-gray-900">{row.xendit_disbursement_id ?? '—'}</p></div>
                                                        <div><span className="text-gray-500">Waktu</span><p className="mt-1 font-semibold text-gray-900">{formatDateTimeId(row.disbursed_at)}</p></div>
                                                        {row.refund_deduction > 0 && <div className="sm:col-span-2"><span className="text-gray-500">Alasan / catatan sengketa{row.dispute_reason ? ` (${row.dispute_reason})` : ''}</span><p className="mt-1 text-gray-900">{row.dispute_note ?? 'Refund dispute diterapkan pada alokasi payout.'}</p></div>}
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
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
