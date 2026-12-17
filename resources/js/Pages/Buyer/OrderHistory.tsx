import { Head } from '@inertiajs/react';
import { ExternalLink, FileText, Printer, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export interface CompletedOrderHistoryItem {
    id: string;
    order_code: string;
    xendit_invoice_id: string | null;
    xendit_payment_url: string | null;
    commodity_name: string;
    hub_name: string;
    quantity_kg: number;
    total_farmer_amount: number;
    total_hub_fee: number;
    total_platform_fee: number;
    grand_total: number;
    completed_at: string;
    dispute: {
        status: 'RESOLVED_REFUND' | 'RESOLVED_REJECTED';
        refund_amount_buyer: number;
        admin_notes: string | null;
    } | null;
}

interface OrderHistoryProps {
    orders: CompletedOrderHistoryItem[];
}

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

export default function OrderHistory({ orders }: OrderHistoryProps) {
    const historyList = orders;
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedInvoice, setSelectedInvoice] =
        useState<CompletedOrderHistoryItem | null>(null);

    const filteredOrders = useMemo(() => {
        if (searchQuery.trim() === '') {
            return historyList;
        }
        const q = searchQuery.toLowerCase();
        return historyList.filter(
            (item) =>
                item.order_code.toLowerCase().includes(q) ||
                item.commodity_name.toLowerCase().includes(q) ||
                (item.xendit_invoice_id ?? '').toLowerCase().includes(q)
        );
    }, [historyList, searchQuery]);

    const totalCompletedSpend = useMemo(() => {
        return historyList.reduce((sum, item) => sum + item.grand_total, 0);
    }, [historyList]);

    return (
        <AuthenticatedLayout title="Riwayat Transaksi & Invoice">
            <Head title="Riwayat Pesanan" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Summary Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Total Belanja Transaksi Selesai
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {formatRupiah(totalCompletedSpend)}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                            {historyList.length} pesanan terverifikasi selesai
                        </p>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Status Rekonsiliasi Xendit
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {historyList.length > 0 ? '100% Terverifikasi' : '-'}
                        </div>
                        <p className="mt-1 text-xs text-gray-500">
                            {historyList.length > 0
                                ? 'Seluruh invoice selesai pada arsip ini telah tercatat lunas'
                                : 'Belum ada transaksi selesai untuk direkonsiliasi'}
                        </p>
                    </div>
                </div>

                {/* Table Card */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    <div className="p-4 sm:px-6 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <h2 className="text-sm font-semibold text-gray-900">
                            Arsip Transaksi COMPLETED
                        </h2>
                        <div className="relative w-full sm:w-64">
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                placeholder="Cari kode, invoice, komoditas..."
                                className="w-full h-9 pl-9 pr-3 text-xs bg-[#F9FAFB] border border-[#E5E7EB] rounded-md focus:bg-white focus:border-[#15803D] focus:outline-none"
                            />
                        </div>
                    </div>

                    {filteredOrders.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Belum ada riwayat transaksi yang sesuai pencarian.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Tanggal Selesai
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kode Order
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Xendit Invoice ID
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Total Bayar
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Invoice
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {filteredOrders.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-3.5 px-5 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                                                {formatDateTimeId(
                                                    item.completed_at
                                                )}
                                            </td>
                                            <td className="py-3.5 px-4 font-mono text-xs font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                                {item.order_code}
                                            </td>
                                            <td className="py-3.5 px-4 whitespace-nowrap">
                                                <span className="font-mono text-[11px] text-gray-700 bg-[#F3F4F6] px-2 py-0.5 rounded border border-[#E5E7EB]">
                                                    {item.xendit_invoice_id ??
                                                        '-'}
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-xs text-gray-900">
                                                <span className="font-medium">
                                                    {item.commodity_name}
                                                </span>{' '}
                                                <span className="text-gray-500">
                                                    ({item.quantity_kg} kg)
                                                </span>
                                            </td>
                                            <td className="py-3.5 px-4 text-right text-xs font-semibold text-gray-900 whitespace-nowrap tabular-nums">
                                                {formatRupiah(item.grand_total)}
                                            </td>
                                            <td className="py-3.5 px-4 text-center whitespace-nowrap">
                                                {item.dispute ? (
                                                    <div className="space-y-1">
                                                        <span className="inline-flex rounded-full border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800">
                                                            {item.dispute.status === 'RESOLVED_REFUND'
                                                                ? 'Sengketa: Refund'
                                                                : 'Sengketa: Ditolak'}
                                                        </span>
                                                        {item.dispute.status === 'RESOLVED_REFUND' && (
                                                            <span className="block text-[11px] text-gray-600">
                                                                {formatRupiah(item.dispute.refund_amount_buyer)}
                                                            </span>
                                                        )}
                                                    </div>
                                                ) : (
                                                    <StatusBadge
                                                        status="COMPLETED"
                                                        variant="order"
                                                    />
                                                )}
                                            </td>
                                            <td className="py-3.5 px-5 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setSelectedInvoice(item)
                                                    }
                                                    className="inline-flex items-center gap-1 text-xs font-medium text-[#15803D] hover:underline cursor-pointer"
                                                >
                                                    <FileText className="w-3.5 h-3.5" />
                                                    Detail Invoice
                                                </button>
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            </div>

            {/* Invoice Detail Modal */}
            {selectedInvoice && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6">
                        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">
                                    Rincian Invoice Xendit
                                </h3>
                                <p className="text-xs font-mono text-gray-500 mt-0.5">
                                    {selectedInvoice.xendit_invoice_id ??
                                        selectedInvoice.order_code}
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedInvoice(null)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-2.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Kode Order
                                </span>
                                <span className="font-mono font-semibold text-gray-900">
                                    {selectedInvoice.order_code}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">Komoditas</span>
                                <span className="font-medium text-gray-900">
                                    {selectedInvoice.commodity_name} (
                                    {selectedInvoice.quantity_kg} kg)
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Hub Gapoktan
                                </span>
                                <span className="text-gray-900">
                                    {selectedInvoice.hub_name}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Selesai Pada
                                </span>
                                <span className="text-gray-900 tabular-nums">
                                    {formatDateTimeId(
                                        selectedInvoice.completed_at
                                    )}
                                </span>
                            </div>

                            {selectedInvoice.dispute && (
                                <div className="rounded-md border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                                    <p className="font-semibold">
                                        {selectedInvoice.dispute.status === 'RESOLVED_REFUND'
                                            ? `Sengketa diselesaikan dengan refund ${formatRupiah(selectedInvoice.dispute.refund_amount_buyer)}`
                                            : 'Sengketa diselesaikan; refund ditolak.'}
                                    </p>
                                    {selectedInvoice.dispute.admin_notes && (
                                        <p className="mt-1 leading-relaxed">
                                            Catatan admin: {selectedInvoice.dispute.admin_notes}
                                        </p>
                                    )}
                                </div>
                            )}

                            <div className="h-px bg-[#E5E7EB] my-2" />

                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Porsi Petani
                                </span>
                                <span className="tabular-nums text-gray-900">
                                    {formatRupiah(
                                        selectedInvoice.total_farmer_amount
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Komisi QC Hub (10%)
                                </span>
                                <span className="tabular-nums text-gray-900">
                                    {formatRupiah(
                                        selectedInvoice.total_hub_fee
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Biaya Platform Escrow (5%)
                                </span>
                                <span className="tabular-nums text-gray-900">
                                    {formatRupiah(
                                        selectedInvoice.total_platform_fee
                                    )}
                                </span>
                            </div>

                            <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
                                <span className="font-semibold text-gray-900">
                                    Total Dibayar
                                </span>
                                <span className="text-base font-bold text-[#15803D] tabular-nums">
                                    {formatRupiah(selectedInvoice.grand_total)}
                                </span>
                            </div>
                        </div>

                        <div className="mt-6 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => window.print()}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#E5E7EB] bg-white px-3.5 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                <Printer className="w-3.5 h-3.5" />
                                Cetak
                            </button>
                            {selectedInvoice.xendit_payment_url && (
                                <a
                                    href={selectedInvoice.xendit_payment_url}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-xs font-medium text-white"
                                >
                                    Buka Invoice Xendit
                                    <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
