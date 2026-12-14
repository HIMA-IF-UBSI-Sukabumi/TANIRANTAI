import { Head } from '@inertiajs/react';
import { CheckCircle2, Search, Wallet } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PayoutStatus, RecipientType } from '@/types';

export interface AdminEscrowLedgerItem {
    id: string;
    order_code: string;
    recipient_type: RecipientType;
    recipient_name: string;
    bank_label: string;
    amount: number;
    xendit_disbursement_id: string | null;
    payout_status: PayoutStatus;
    disbursed_at: string | null;
    created_at: string;
}

interface EscrowLedgerProps {
    ledgers?: AdminEscrowLedgerItem[];
}

const SAMPLE_LEDGERS: AdminEscrowLedgerItem[] = [
    {
        id: 'led-1',
        order_code: 'TR-20261202-0001',
        recipient_type: 'FARMER',
        recipient_name: 'Budi Santoso',
        bank_label: 'BCA • 7770123456',
        amount: 1275000,
        xendit_disbursement_id: null,
        payout_status: 'HELD_IN_ESCROW',
        disbursed_at: null,
        created_at: '2026-12-02T09:15:00Z',
    },
    {
        id: 'led-2',
        order_code: 'TR-20261202-0001',
        recipient_type: 'GAPOKTAN',
        recipient_name: 'Gapoktan Tani Makmur',
        bank_label: 'BRI • 002301001234501',
        amount: 150000,
        xendit_disbursement_id: null,
        payout_status: 'HELD_IN_ESCROW',
        disbursed_at: null,
        created_at: '2026-12-02T09:15:00Z',
    },
    {
        id: 'led-3',
        order_code: 'TR-20261201-8X9A',
        recipient_type: 'FARMER',
        recipient_name: 'Budi Santoso',
        bank_label: 'BCA • 7770123456',
        amount: 2000000,
        xendit_disbursement_id: 'disb_xnd_99182a7f',
        payout_status: 'COMPLETED',
        disbursed_at: '2026-12-02T14:10:00Z',
        created_at: '2026-12-01T06:00:00Z',
    },
    {
        id: 'led-4',
        order_code: 'TR-20261201-8X9A',
        recipient_type: 'PLATFORM_FEE',
        recipient_name: 'Platform TaniRantai',
        bank_label: 'Escrow Fee 5%',
        amount: 100000,
        xendit_disbursement_id: 'settle_plt_99182a',
        payout_status: 'COMPLETED',
        disbursed_at: '2026-12-02T14:10:00Z',
        created_at: '2026-12-01T06:00:00Z',
    },
    {
        id: 'led-5',
        order_code: 'TR-20261129-12B8',
        recipient_type: 'GAPOKTAN',
        recipient_name: 'Gapoktan Subur Rahayu',
        bank_label: 'BCA • 7770981123',
        amount: 240000,
        xendit_disbursement_id: null,
        payout_status: 'PROCESSING',
        disbursed_at: null,
        created_at: '2026-11-29T10:30:00Z',
    },
];

const RECIPIENT_BADGE: Record<RecipientType, string> = {
    FARMER: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
    GAPOKTAN: 'bg-sky-50 text-sky-700 border-sky-200',
    PLATFORM_FEE: 'bg-[#F3F4F6] text-gray-700 border-[#E5E7EB]',
};

type LedgerFilter = 'all' | PayoutStatus;

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateTimeId(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export default function EscrowLedger({ ledgers }: EscrowLedgerProps) {
    const ledgerList = ledgers ?? SAMPLE_LEDGERS;
    const [statusFilter, setStatusFilter] = useState<LedgerFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const summary = useMemo(() => {
        let held = 0;
        let completedPayout = 0;
        let platformFee = 0;

        ledgerList.forEach((item) => {
            if (
                item.payout_status === 'HELD_IN_ESCROW' ||
                item.payout_status === 'PROCESSING'
            ) {
                held += item.amount;
            }
            if (item.payout_status === 'COMPLETED') {
                if (item.recipient_type === 'PLATFORM_FEE') {
                    platformFee += item.amount;
                } else {
                    completedPayout += item.amount;
                }
            }
        });

        return { held, completedPayout, platformFee };
    }, [ledgerList]);

    const filteredLedgers = useMemo(() => {
        return ledgerList.filter((row) => {
            if (statusFilter !== 'all' && row.payout_status !== statusFilter) {
                return false;
            }
            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    row.order_code.toLowerCase().includes(q) ||
                    row.recipient_name.toLowerCase().includes(q) ||
                    (row.xendit_disbursement_id ?? '')
                        .toLowerCase()
                        .includes(q)
                );
            }
            return true;
        });
    }, [ledgerList, statusFilter, searchQuery]);

    return (
        <AuthenticatedLayout title="Audit Buku Besar Escrow & Payout">
            <Head title="Buku Besar Escrow" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* 1. KPI Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Dana Tertahan di Escrow
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {formatRupiah(summary.held)}
                        </div>
                        <p className="mt-2 text-xs text-gray-500">
                            Menunggu konfirmasi terima / auto-release 12 jam
                        </p>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Total Dana Cair ke Petani &amp; Hub
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {formatRupiah(summary.completedPayout)}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#15803D]" />
                            <span>Disbursement Xendit terverifikasi</span>
                        </div>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Pendapatan Platform (Fee 5%)
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {formatRupiah(summary.platformFee)}
                        </div>
                        <div className="mt-2 flex items-center gap-1.5 text-xs text-gray-500">
                            <Wallet className="w-3.5 h-3.5 text-gray-400" />
                            <span>Akumulasi settlement platform</span>
                        </div>
                    </div>
                </div>

                {/* 2. Filter Bar */}
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
                    <div className="inline-flex flex-wrap p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: 'Semua' },
                                {
                                    id: 'HELD_IN_ESCROW',
                                    label: 'HELD_IN_ESCROW',
                                },
                                { id: 'PROCESSING', label: 'PROCESSING' },
                                { id: 'COMPLETED', label: 'COMPLETED' },
                                { id: 'FAILED', label: 'FAILED' },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setStatusFilter(tab.id)}
                                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                    statusFilter === tab.id
                                        ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                        : 'text-gray-600 hover:text-gray-900 border border-transparent'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full lg:w-72">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode order, penerima, Xendit ID..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* 3. Audit Ledger Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {filteredLedgers.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Tidak ada mutasi escrow yang sesuai filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Waktu
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kode Order
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Penerima Dana &amp; Peran
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Xendit Disbursement ID
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Nominal
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status Payout
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {filteredLedgers.map((row) => (
                                        <tr
                                            key={row.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-3.5 px-5 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                                                {formatDateTimeId(
                                                    row.disbursed_at ??
                                                        row.created_at
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                                {row.order_code}
                                            </td>
                                            <td className="py-3.5 px-4">
                                                <div className="flex items-center gap-2">
                                                    <span className="text-sm font-medium text-gray-900">
                                                        {row.recipient_name}
                                                    </span>
                                                    <span
                                                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                                            RECIPIENT_BADGE[
                                                                row
                                                                    .recipient_type
                                                            ]
                                                        }`}
                                                    >
                                                        {row.recipient_type}
                                                    </span>
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {row.bank_label}
                                                </div>
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="font-mono text-[11px] text-gray-700 bg-[#F3F4F6] px-2 py-0.5 rounded border border-[#E5E7EB]">
                                                    {row.xendit_disbursement_id ??
                                                        '—'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right text-sm font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                                {formatRupiah(row.amount)}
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
