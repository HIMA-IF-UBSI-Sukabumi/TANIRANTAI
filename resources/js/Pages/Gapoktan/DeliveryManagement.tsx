import { Head, Link, router } from '@inertiajs/react';
import { MapPin, Search, Truck } from 'lucide-react';
import { useMemo, useState } from 'react';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PreOrderStatus } from '@/types';

export interface GapoktanDeliveryOrder {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    buyer_business_name: string;
    outlet_address: string;
    status: PreOrderStatus;
    courier_name: string | null;
}

interface DeliveryManagementProps {
    deliveries?: GapoktanDeliveryOrder[];
}

const SAMPLE_DELIVERIES: GapoktanDeliveryOrder[] = [
    {
        id: 'deliv-1',
        order_code: 'TR-20261203-11C2',
        commodity_name: 'Cabai Keriting Merah',
        quantity_kg: 100,
        buyer_business_name: 'Resto Sunda Rasa',
        outlet_address: 'Jl. Raya Cianjur No. 42, Cianjur',
        status: 'IN_TRANSIT',
        courier_name: 'Dedi Kurniawan (Pikap L300)',
    },
    {
        id: 'deliv-2',
        order_code: 'TR-20261204-55E1',
        commodity_name: 'Buncis Kenya Ekspor',
        quantity_kg: 150,
        buyer_business_name: 'Kopi Nusantara',
        outlet_address: 'Jl. Braga No. 88, Kota Bandung',
        status: 'QC_VERIFIED',
        courier_name: null,
    },
    {
        id: 'deliv-3',
        order_code: 'TR-20261201-8X9A',
        commodity_name: 'Tomat Servo Grade A',
        quantity_kg: 200,
        buyer_business_name: 'Hotel Grand Indah',
        outlet_address: 'Jl. Dago No. 120, Kota Bandung',
        status: 'DELIVERED',
        courier_name: 'Asep Suryana (Van Box)',
    },
];

type DeliveryTab = 'all' | 'QC_VERIFIED' | 'IN_TRANSIT' | 'DELIVERED';

export default function DeliveryManagement({
    deliveries,
}: DeliveryManagementProps) {
    const deliveryList = deliveries ?? SAMPLE_DELIVERIES;
    const [activeTab, setActiveTab] = useState<DeliveryTab>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [dispatchingId, setDispatchingId] = useState<string | null>(null);

    const filteredDeliveries = useMemo(() => {
        return deliveryList.filter((item) => {
            if (activeTab !== 'all' && item.status !== activeTab) {
                return false;
            }
            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    item.order_code.toLowerCase().includes(q) ||
                    item.commodity_name.toLowerCase().includes(q) ||
                    item.buyer_business_name.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [deliveryList, activeTab, searchQuery]);

    const handleMarkInTransit = (orderId: string) => {
        setDispatchingId(orderId);
        router.post(
            `/gapoktan/orders/${orderId}/in-transit`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setDispatchingId(null),
            }
        );
    };

    return (
        <AuthenticatedLayout title="Manajemen Pengiriman Armada Hub">
            <Head title="Manajemen Pengiriman" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Filter & Search */}
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="inline-flex flex-wrap p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: 'Semua' },
                                { id: 'QC_VERIFIED', label: 'Siap Muat' },
                                { id: 'IN_TRANSIT', label: 'Dalam Perjalanan' },
                                { id: 'DELIVERED', label: 'Sudah Tiba' },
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

                    <div className="relative w-full md:w-72">
                        <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                            placeholder="Cari kode order, tujuan buyer..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* Delivery Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    {filteredDeliveries.length === 0 ? (
                        <div className="p-10 text-center text-sm text-gray-500">
                            Tidak ada jadwal pengiriman yang sesuai filter.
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
                                            Komoditas
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Tujuan Outlet Buyer
                                        </th>
                                        <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                            Kurir / Armada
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
                                    {filteredDeliveries.map((item) => (
                                        <tr
                                            key={item.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-4 px-5 whitespace-nowrap">
                                                <span className="font-mono text-xs font-semibold text-gray-900 tabular-nums">
                                                    {item.order_code}
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 whitespace-nowrap">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {item.commodity_name}
                                                </div>
                                                <div className="text-xs text-gray-500 tabular-nums">
                                                    {item.quantity_kg} kg Grade A
                                                </div>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {item.buyer_business_name}
                                                </div>
                                                <div className="flex items-center gap-1 text-xs text-gray-500 mt-0.5">
                                                    <MapPin className="w-3 h-3 shrink-0" />
                                                    <span className="truncate max-w-xs">
                                                        {item.outlet_address}
                                                    </span>
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-xs text-gray-700">
                                                {item.courier_name ?? (
                                                    <span className="text-gray-400">
                                                        Belum ditugaskan
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <StatusBadge
                                                    status={item.status}
                                                    variant="order"
                                                />
                                            </td>
                                            <td className="py-4 px-5 text-right whitespace-nowrap">
                                                <div className="inline-flex items-center gap-2">
                                                    {item.status ===
                                                        'QC_VERIFIED' && (
                                                        <button
                                                            type="button"
                                                            disabled={
                                                                dispatchingId ===
                                                                item.id
                                                            }
                                                            onClick={() =>
                                                                handleMarkInTransit(
                                                                    item.id
                                                                )
                                                            }
                                                            className="inline-flex items-center gap-1 rounded-md border border-[#15803D] bg-white hover:bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] disabled:opacity-50 cursor-pointer"
                                                        >
                                                            <Truck className="w-3.5 h-3.5" />
                                                            {dispatchingId ===
                                                            item.id
                                                                ? 'Memproses...'
                                                                : 'Berangkatkan'}
                                                        </button>
                                                    )}

                                                    <Link
                                                        href={`/gapoktan/deliveries/${item.id}`}
                                                        className="rounded-md bg-[#15803D] hover:bg-[#166534] px-3 py-1.5 text-xs font-medium text-white transition-colors"
                                                    >
                                                        {item.status ===
                                                        'DELIVERED'
                                                            ? 'Lihat POD'
                                                            : 'Input POD'}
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
