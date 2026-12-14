import { Head, router } from '@inertiajs/react';
import { Lock, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PayoutStatus, PreOrderStatus } from '@/types';

interface IncomingOrderItem {
    id: string;
    order_code: string;
    commodity_name: string;
    estimated_harvest_date: string | null;
    quantity_kg: number;
    farmer_price_per_kg: number;
    total_farmer_amount: number;
    status: PreOrderStatus;
    delivered_at: string | null;
    completed_at: string | null;
    buyer_business_name: string;
    buyer_business_type: string;
    buyer_address: string;
    payout_status: PayoutStatus | null;
}

interface IncomingOrdersProps {
    hubName: string | null;
    orders: IncomingOrderItem[];
}

type FilterTab = 'all' | 'action' | 'transit' | 'done';

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateId(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

export default function IncomingOrders({
    hubName,
    orders,
}: IncomingOrdersProps) {
    const [activeTab, setActiveTab] = useState<FilterTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedOrder, setSelectedOrder] =
        useState<IncomingOrderItem | null>(null);
    const [submittingId, setSubmittingId] = useState<string | null>(null);

    const filteredOrders = useMemo(() => {
        return orders.filter((order) => {
            if (activeTab === 'action' && order.status !== 'PRE_ORDERED') {
                return false;
            }
            if (
                activeTab === 'transit' &&
                !['HARVESTED', 'QC_VERIFIED', 'IN_TRANSIT', 'DELIVERED'].includes(
                    order.status
                )
            ) {
                return false;
            }
            if (
                activeTab === 'done' &&
                !['COMPLETED', 'CANCELLED', 'DISPUTED'].includes(order.status)
            ) {
                return false;
            }

            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    order.order_code.toLowerCase().includes(q) ||
                    order.commodity_name.toLowerCase().includes(q) ||
                    order.buyer_business_name.toLowerCase().includes(q)
                );
            }

            return true;
        });
    }, [orders, activeTab, searchQuery]);

    const handleMarkHarvested = (orderId: string) => {
        setSubmittingId(orderId);
        router.post(
            `/farmer/orders/${orderId}/mark-harvested`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setSubmittingId(null),
            }
        );
    };

    return (
        <AuthenticatedLayout title="Pesanan Pre-Order Masuk">
            <Head title="Pesanan Masuk" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Filter & Search Bar */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="inline-flex p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: 'Semua' },
                                { id: 'action', label: 'Siap Setor' },
                                { id: 'transit', label: 'Proses Hub & Kirim' },
                                { id: 'done', label: 'Selesai' },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveTab(tab.id)}
                                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                    activeTab === tab.id
                                        ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                        : 'text-gray-600 hover:text-gray-900 border border-transparent'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full sm:w-72">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode order, komoditas, pembeli..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* Orders Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {filteredOrders.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Tidak ada pesanan pre-order yang sesuai filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="border-b border-[#E5E7EB] bg-[#F9FAFB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kode Order
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Kuantitas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Pembeli B2B
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Hak Bersih Petani
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status Pesanan
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Aksi
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {filteredOrders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-4 px-5 align-top whitespace-nowrap">
                                                <span className="font-mono text-xs font-semibold text-gray-900 tabular-nums">
                                                    {order.order_code}
                                                </span>
                                                <span className="block text-[11px] text-gray-500 mt-0.5 tabular-nums">
                                                    Panen{' '}
                                                    {formatDateId(
                                                        order.estimated_harvest_date
                                                    )}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 align-top whitespace-nowrap">
                                                <span className="text-sm font-medium text-gray-900">
                                                    {order.commodity_name}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                                                <span className="text-sm font-semibold text-gray-900 tabular-nums">
                                                    {order.quantity_kg} kg
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 align-top">
                                                <span className="text-sm font-medium text-gray-900 block">
                                                    {order.buyer_business_name}
                                                </span>
                                                <span className="text-xs text-gray-500 block mt-0.5">
                                                    {order.buyer_business_type}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 align-top text-right whitespace-nowrap">
                                                <span className="text-sm font-semibold text-[#15803D] tabular-nums block">
                                                    {formatRupiah(
                                                        order.total_farmer_amount
                                                    )}
                                                </span>
                                                <span className="text-[11px] text-gray-500 tabular-nums block mt-0.5">
                                                    {formatRupiah(
                                                        order.farmer_price_per_kg
                                                    )}
                                                    /kg bersih
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 align-top text-center whitespace-nowrap">
                                                <div className="flex flex-col items-center gap-1">
                                                    <StatusBadge
                                                        status={order.status}
                                                        variant="order"
                                                    />
                                                    {order.payout_status && (
                                                        <StatusBadge
                                                            status={
                                                                order.payout_status
                                                            }
                                                            variant="payout"
                                                        />
                                                    )}
                                                </div>
                                            </td>
                                            <td className="py-4 px-5 align-top text-right whitespace-nowrap">
                                                {order.status ===
                                                'PRE_ORDERED' ? (
                                                    <button
                                                        type="button"
                                                        disabled={
                                                            submittingId ===
                                                            order.id
                                                        }
                                                        onClick={() =>
                                                            handleMarkHarvested(
                                                                order.id
                                                            )
                                                        }
                                                        className="rounded-md bg-[#15803D] hover:bg-[#166534] px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                                                    >
                                                        {submittingId ===
                                                        order.id
                                                            ? 'Memproses...'
                                                            : 'Konfirmasi Setor'}
                                                    </button>
                                                ) : (
                                                    <button
                                                        type="button"
                                                        onClick={() =>
                                                            setSelectedOrder(
                                                                order
                                                            )
                                                        }
                                                        className="text-xs font-medium text-gray-600 hover:text-gray-900 underline underline-offset-4 cursor-pointer"
                                                    >
                                                        Lihat Rincian
                                                    </button>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}

                    <div className="px-5 py-3 bg-[#F9FAFB] border-t border-[#E5E7EB] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
                        <span>
                            Menampilkan{' '}
                            <strong className="font-semibold text-gray-900 tabular-nums">
                                {filteredOrders.length}
                            </strong>{' '}
                            dari{' '}
                            <strong className="font-semibold text-gray-900 tabular-nums">
                                {orders.length}
                            </strong>{' '}
                            pesanan
                        </span>
                        {hubName && (
                            <span>
                                Hub Gapoktan:{' '}
                                <strong className="font-medium text-gray-900">
                                    {hubName}
                                </strong>
                            </span>
                        )}
                    </div>
                </div>

                {/* Escrow Security Callout */}
                <div className="border border-[#E5E7EB] bg-white rounded-lg p-4 flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-[#F0FDF4] border border-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                        <Lock className="w-4 h-4" />
                    </div>
                    <div>
                        <h3 className="text-sm font-semibold text-gray-900">
                            Sistem Escrow Kustodian Terintegrasi
                        </h3>
                        <p className="mt-0.5 text-xs text-gray-600 leading-relaxed">
                            Seluruh pesanan berstatus PRE_ORDERED ke atas telah
                            dikunci dananya di rekening escrow Xendit. Anda
                            menerima 100% hak bersih petani tanpa potongan
                            tengkulak setelah komoditas lolos uji timbang Hub dan
                            diterima pembeli.
                        </p>
                    </div>
                </div>
            </div>

            {/* Order Detail Modal */}
            {selectedOrder && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6">
                        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900 font-mono">
                                    {selectedOrder.order_code}
                                </h3>
                                <p className="text-xs text-gray-500">
                                    {selectedOrder.commodity_name} •{' '}
                                    {selectedOrder.quantity_kg} kg
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setSelectedOrder(null)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <div className="mt-4 space-y-3 text-xs">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Pembeli B2B</span>
                                <span className="font-medium text-gray-900">
                                    {selectedOrder.buyer_business_name} (
                                    {selectedOrder.buyer_business_type})
                                </span>
                            </div>
                            <div className="flex justify-between gap-4">
                                <span className="text-gray-500 shrink-0">
                                    Alamat Outlet
                                </span>
                                <span className="text-right text-gray-700">
                                    {selectedOrder.buyer_address}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Hak Bersih Petani
                                </span>
                                <span className="font-semibold text-[#15803D] tabular-nums">
                                    {formatRupiah(
                                        selectedOrder.total_farmer_amount
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between items-center pt-2 border-t border-[#F3F4F6]">
                                <span className="text-gray-500">
                                    Status Pesanan
                                </span>
                                <StatusBadge
                                    status={selectedOrder.status}
                                    variant="order"
                                />
                            </div>
                            {selectedOrder.payout_status && (
                                <div className="flex justify-between items-center">
                                    <span className="text-gray-500">
                                        Status Escrow
                                    </span>
                                    <StatusBadge
                                        status={selectedOrder.payout_status}
                                        variant="payout"
                                    />
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
