import { Head, Link } from '@inertiajs/react';
import { CheckCircle2, ClipboardCheck, Search, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PreOrderStatus } from '@/types';

export interface GapoktanStockOrder {
    id: string;
    order_code: string;
    farmer_name: string;
    farmer_region: string;
    commodity_name: string;
    quantity_kg: number;
    buyer_business_name: string;
    buyer_city: string;
    status: PreOrderStatus;
    estimated_harvest_date: string;
}

interface StockIncomingProps {
    orders?: GapoktanStockOrder[];
}

const SAMPLE_STOCK_ORDERS: GapoktanStockOrder[] = [
    {
        id: 'qc-order-1',
        order_code: 'TR-20261203-11C2',
        farmer_name: 'Budi Santoso',
        farmer_region: 'Lahan 4.500 m² • Lembang',
        commodity_name: 'Cabai Keriting Merah',
        quantity_kg: 100,
        buyer_business_name: 'Resto Sunda Rasa',
        buyer_city: 'Cianjur',
        status: 'HARVESTED',
        estimated_harvest_date: '2026-12-03',
    },
    {
        id: 'qc-order-2',
        order_code: 'TR-20261204-55E1',
        farmer_name: 'Slamet Riyadi',
        farmer_region: 'Lahan 3.200 m² • Cisaat',
        commodity_name: 'Buncis Kenya Ekspor',
        quantity_kg: 150,
        buyer_business_name: 'Kopi Nusantara',
        buyer_city: 'Bandung',
        status: 'PRE_ORDERED',
        estimated_harvest_date: '2026-12-04',
    },
    {
        id: 'qc-order-3',
        order_code: 'TR-20261201-8X9A',
        farmer_name: 'Budi Santoso',
        farmer_region: 'Lahan 4.500 m² • Lembang',
        commodity_name: 'Tomat Servo Grade A',
        quantity_kg: 200,
        buyer_business_name: 'Hotel Grand Indah',
        buyer_city: 'Bandung',
        status: 'QC_VERIFIED',
        estimated_harvest_date: '2026-12-01',
    },
];

type QueueTab = 'all' | 'pending_qc' | 'qc_verified';

export default function StockIncoming({ orders }: StockIncomingProps) {
    const orderList = orders ?? SAMPLE_STOCK_ORDERS;
    const [activeTab, setActiveTab] = useState<QueueTab>('all');
    const [searchQuery, setSearchQuery] = useState('');

    const pendingQcCount = useMemo(
        () =>
            orderList.filter((o) =>
                ['PRE_ORDERED', 'HARVESTED'].includes(o.status)
            ).length,
        [orderList]
    );

    const verifiedCount = useMemo(
        () => orderList.filter((o) => o.status === 'QC_VERIFIED').length,
        [orderList]
    );

    const filteredOrders = useMemo(() => {
        return orderList.filter((order) => {
            if (
                activeTab === 'pending_qc' &&
                !['PRE_ORDERED', 'HARVESTED'].includes(order.status)
            ) {
                return false;
            }
            if (activeTab === 'qc_verified' && order.status !== 'QC_VERIFIED') {
                return false;
            }
            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    order.order_code.toLowerCase().includes(q) ||
                    order.farmer_name.toLowerCase().includes(q) ||
                    order.commodity_name.toLowerCase().includes(q) ||
                    order.buyer_business_name.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [orderList, activeTab, searchQuery]);

    return (
        <AuthenticatedLayout title="Antrean Setoran Panen & QC">
            <Head title="Stok Masuk Hub" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* 1. KPI Summary Strip */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Menunggu Inspeksi QC
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {pendingQcCount} Pesanan
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Siap ditimbang &amp; disortir di loading dock
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Lolos QC_VERIFIED
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {verifiedCount} Pesanan
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Siap dialokasikan ke armada pengiriman
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Akurasi Sortir Hub
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            99.2%
                        </div>
                        <span className="mt-1 block text-xs text-[#15803D]">
                            Susut terdata 0.42% (Normal)
                        </span>
                    </div>
                </div>

                {/* 2. Filter Tabs & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="inline-flex flex-wrap p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        <button
                            type="button"
                            onClick={() => setActiveTab('all')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                activeTab === 'all'
                                    ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                    : 'text-gray-600 hover:text-gray-900 border border-transparent'
                            }`}
                        >
                            Semua ({orderList.length})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('pending_qc')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                activeTab === 'pending_qc'
                                    ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                    : 'text-gray-600 hover:text-gray-900 border border-transparent'
                            }`}
                        >
                            Menunggu QC ({pendingQcCount})
                        </button>
                        <button
                            type="button"
                            onClick={() => setActiveTab('qc_verified')}
                            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                activeTab === 'qc_verified'
                                    ? 'bg-white text-gray-900 border border-[#E5E7EB]'
                                    : 'text-gray-600 hover:text-gray-900 border border-transparent'
                            }`}
                        >
                            QC_VERIFIED ({verifiedCount})
                        </button>
                    </div>

                    <div className="relative w-full sm:w-64">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode order, petani..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* 3. Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {filteredOrders.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Tidak ada antrean setoran panen yang sesuai filter.
                        </div>
                    ) : (
                        <div className="overflow-x-auto">
                            <table className="w-full text-left border-collapse">
                                <thead>
                                    <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                        <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kode Order
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Petani Penyetor
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                            Target Kuota
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Pembeli B2B
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-center">
                                            Status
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
                                            <td className="py-4 px-5 whitespace-nowrap">
                                                <span className="font-mono text-xs font-semibold text-gray-900 tabular-nums">
                                                    {order.order_code}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {order.farmer_name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {order.farmer_region}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-sm font-medium text-gray-900 whitespace-nowrap">
                                                {order.commodity_name}
                                            </td>
                                            <td className="py-4 px-4 text-right whitespace-nowrap text-sm font-semibold text-gray-900 tabular-nums">
                                                {order.quantity_kg} kg
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {order.buyer_business_name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    {order.buyer_city}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <StatusBadge
                                                    status={order.status}
                                                    variant="order"
                                                />
                                            </td>
                                            <td className="py-4 px-5 text-right whitespace-nowrap">
                                                {order.status ===
                                                'QC_VERIFIED' ? (
                                                    <Link
                                                        href={`/gapoktan/deliveries/${order.id}`}
                                                        className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D] bg-white hover:bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] transition-colors"
                                                    >
                                                        <Truck className="w-3.5 h-3.5" />
                                                        Kirim Armada
                                                    </Link>
                                                ) : (
                                                    <Link
                                                        href="/gapoktan/qc-inspection"
                                                        className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-3 py-1.5 text-xs font-medium text-white transition-colors"
                                                    >
                                                        <ClipboardCheck className="w-3.5 h-3.5" />
                                                        Input Hasil QC
                                                    </Link>
                                                )}
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex items-center gap-3 text-xs text-gray-600">
                    <CheckCircle2 className="w-4 h-4 text-[#15803D] shrink-0" />
                    <span>
                        Pastikan berat lolos Grade A minimal memenuhi target
                        kuota kontrak B2B sebelum mengubah status ke{' '}
                        <strong className="text-gray-900">QC_VERIFIED</strong>.
                    </span>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
