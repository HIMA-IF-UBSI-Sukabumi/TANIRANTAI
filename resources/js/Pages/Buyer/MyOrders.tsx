import { Head, Link, router } from '@inertiajs/react';
import { ExternalLink, Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PreOrderStatus } from '@/types';

export interface BuyerOrderSummary {
    id: string;
    order_code: string;
    commodity_name: string;
    hub_name: string;
    estimated_harvest_date: string;
    quantity_kg: number;
    grand_total: number;
    status: PreOrderStatus;
    xendit_payment_url: string | null;
    delivered_at: string | null;
}

interface MyOrdersProps {
    orders: BuyerOrderSummary[];
}

type OrderFilter = 'all' | 'pending' | 'progress' | 'delivered' | 'disputed';

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

export default function MyOrders({ orders }: MyOrdersProps) {
    const orderList = orders;
    const [activeFilter, setActiveFilter] = useState<OrderFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const filteredOrders = useMemo(() => {
        return orderList.filter((order) => {
            if (
                activeFilter === 'pending' &&
                order.status !== 'PENDING_PAYMENT'
            ) {
                return false;
            }
            if (
                activeFilter === 'progress' &&
                ![
                    'PRE_ORDERED',
                    'HARVESTED',
                    'QC_VERIFIED',
                    'IN_TRANSIT',
                ].includes(order.status)
            ) {
                return false;
            }
            if (activeFilter === 'delivered' && order.status !== 'DELIVERED') {
                return false;
            }
            if (activeFilter === 'disputed' && order.status !== 'DISPUTED') {
                return false;
            }

            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    order.order_code.toLowerCase().includes(q) ||
                    order.commodity_name.toLowerCase().includes(q) ||
                    order.hub_name.toLowerCase().includes(q)
                );
            }

            return true;
        });
    }, [orderList, activeFilter, searchQuery]);

    return (
        <AuthenticatedLayout title="Pesanan Pre-Order Aktif">
            <Head title="Pesanan Saya" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Filter & Search Bar */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="inline-flex flex-wrap p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: 'Semua' },
                                { id: 'pending', label: 'Menunggu Bayar' },
                                { id: 'progress', label: 'Diproses / Kirim' },
                                { id: 'delivered', label: 'Perlu Verifikasi' },
                                { id: 'disputed', label: 'Sengketa' },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setActiveFilter(tab.id)}
                                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                    activeFilter === tab.id
                                        ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                        : 'text-gray-600 hover:text-gray-900 border border-transparent'
                                }`}
                            >
                                {tab.label}
                            </button>
                        ))}
                    </div>

                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode order atau komoditas..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* Orders Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {filteredOrders.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Tidak ada pesanan aktif yang sesuai dengan filter.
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
                                            Komoditas &amp; Hub
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Kuantitas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Total Escrow
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status
                                        </th>
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Aksi Cepat
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y divide-[#E5E7EB]">
                                    {filteredOrders.map((order) => (
                                        <tr
                                            key={order.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-4 px-5 whitespace-nowrap">
                                                <span className="font-mono text-xs font-semibold text-gray-900 tabular-nums">
                                                    {order.order_code}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {order.commodity_name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {order.hub_name}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-right whitespace-nowrap text-sm font-medium text-gray-900 tabular-nums">
                                                {order.quantity_kg} kg
                                            </td>
                                            <td className="py-4 px-4 text-right whitespace-nowrap text-sm font-semibold text-gray-900 tabular-nums">
                                                {formatRupiah(
                                                    order.grand_total
                                                )}
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <StatusBadge
                                                    status={order.status}
                                                    variant="order"
                                                />
                                            </td>
                                            <td className="py-4 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    {order.status ===
                                                        'PENDING_PAYMENT' &&
                                                        order.xendit_payment_url && (
                                                            <a
                                                                href={
                                                                    order.xendit_payment_url
                                                                }
                                                                target="_blank"
                                                                rel="noopener noreferrer"
                                                                className="inline-flex items-center gap-1 rounded-md bg-[#15803D] hover:bg-[#166534] px-3 py-1.5 text-xs font-medium text-white transition-colors"
                                                            >
                                                                Lanjut Bayar via Xendit
                                                                <ExternalLink className="w-3 h-3" />
                                                            </a>
                                                        )}

                                                    {order.status === 'PENDING_PAYMENT' && (
                                                        <button
                                                            type="button"
                                                            onClick={() => {
                                                                if (window.confirm('Batalkan pre-order ini? Kuota panen akan dikembalikan dan pesanan yang sudah dibatalkan tidak dapat dilanjutkan.')) {
                                                                    router.post(`/buyer/orders/${order.id}/cancel`, {}, { preserveScroll: true });
                                                                }
                                                            }}
                                                            className="rounded-md border border-red-200 px-3 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50"
                                                        >
                                                            Batalkan
                                                        </button>
                                                    )}

                                                    <Link
                                                        href={`/buyer/orders/${order.id}`}
                                                        className={`rounded-md px-3 py-1.5 text-xs font-medium border transition-colors ${
                                                            order.status ===
                                                            'DELIVERED'
                                                                ? 'bg-[#15803D] text-white border-[#15803D] hover:bg-[#166534]'
                                                                : 'bg-white text-gray-700 border-[#E5E7EB] hover:bg-gray-50'
                                                        }`}
                                                    >
                                                        Detail &amp; Verifikasi
                                                    </Link>
                                                </div>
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
