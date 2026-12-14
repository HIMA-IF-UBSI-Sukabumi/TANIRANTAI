import { Head } from '@inertiajs/react';
import { ShieldCheck } from 'lucide-react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PayoutStatus } from '@/types';

export interface CommissionPayoutItem {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    amount: number;
    payout_status: PayoutStatus;
    xendit_disbursement_id: string | null;
    disbursed_at: string | null;
}

interface CommissionReportProps {
    summary?: {
        hub_name: string;
        completed_commission: number;
        held_commission: number;
        dispute_rate: number;
        bank_code: string;
        bank_account_number: string;
    };
    payouts?: CommissionPayoutItem[];
}

const SAMPLE_SUMMARY = {
    hub_name: 'Gapoktan Tani Makmur',
    completed_commission: 3850000,
    held_commission: 450000,
    dispute_rate: 0.4,
    bank_code: 'BRI',
    bank_account_number: '002301001234501',
};

const SAMPLE_PAYOUTS: CommissionPayoutItem[] = [
    {
        id: 'com-1',
        order_code: 'TR-20261202-0001',
        commodity_name: 'Tomat Servo Grade A',
        quantity_kg: 150,
        amount: 150000,
        payout_status: 'HELD_IN_ESCROW',
        xendit_disbursement_id: null,
        disbursed_at: null,
    },
    {
        id: 'com-2',
        order_code: 'TR-20261125-33K1',
        commodity_name: 'Cabai Merah Keriting',
        quantity_kg: 120,
        amount: 336000,
        payout_status: 'COMPLETED',
        xendit_disbursement_id: 'DISB-XND-99104',
        disbursed_at: '2026-11-26T18:05:00Z',
    },
    {
        id: 'com-3',
        order_code: 'TR-20261118-09B4',
        commodity_name: 'Tomat Servo Grade A',
        quantity_kg: 250,
        amount: 250000,
        payout_status: 'COMPLETED',
        xendit_disbursement_id: 'DISB-XND-88219',
        disbursed_at: '2026-11-19T14:20:00Z',
    },
];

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
    const activeSummary = summary ?? SAMPLE_SUMMARY;
    const payoutList = payouts ?? SAMPLE_PAYOUTS;
    const isHealthyDisputeRate = activeSummary.dispute_rate < 2.0;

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
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {payoutList.map((row) => (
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
                                        </tr>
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
