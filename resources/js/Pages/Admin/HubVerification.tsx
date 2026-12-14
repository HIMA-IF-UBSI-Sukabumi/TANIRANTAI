import { Head } from '@inertiajs/react';
import { CheckCircle2, MapPin, Search, ShieldAlert } from 'lucide-react';
import { useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export interface AdminHubItem {
    id: string;
    hub_name: string;
    leader_name: string;
    address_text: string;
    latitude: string;
    longitude: string;
    bank_code: string;
    bank_account_number: string;
    farmer_count: number;
    dispute_rate: number;
    is_verified: boolean;
}

interface HubVerificationProps {
    hubs?: AdminHubItem[];
}

const SAMPLE_HUBS: AdminHubItem[] = [
    {
        id: 'hub-1',
        hub_name: 'Gapoktan Tani Makmur',
        leader_name: 'H. Sutrisno',
        address_text: 'Jl. Raya Lembang No. 45, Kab. Bandung Barat',
        latitude: '-6.81170000',
        longitude: '107.61750000',
        bank_code: 'BRI',
        bank_account_number: '002301001234501',
        farmer_count: 34,
        dispute_rate: 0.8,
        is_verified: true,
    },
    {
        id: 'hub-2',
        hub_name: 'Gapoktan Subur Rahayu',
        leader_name: 'Dadan Setiawan',
        address_text: 'Pangalengan, Kab. Bandung, Jawa Barat',
        latitude: '-7.17530000',
        longitude: '107.56890000',
        bank_code: 'BCA',
        bank_account_number: '7770981123',
        farmer_count: 21,
        dispute_rate: 1.4,
        is_verified: true,
    },
    {
        id: 'hub-3',
        hub_name: 'Gapoktan Maju Bersama',
        leader_name: 'Asep Kurnia',
        address_text: 'Cisaat, Kab. Sukabumi, Jawa Barat',
        latitude: '-6.90510000',
        longitude: '106.88940000',
        bank_code: 'BNI',
        bank_account_number: '0456123987',
        farmer_count: 15,
        dispute_rate: 0.0,
        is_verified: false,
    },
    {
        id: 'hub-4',
        hub_name: 'Gapoktan Karya Tani',
        leader_name: 'Suryadi',
        address_text: 'Getasan, Kab. Semarang, Jawa Tengah',
        latitude: '-7.38210000',
        longitude: '110.42190000',
        bank_code: 'MANDIRI',
        bank_account_number: '137000881234',
        farmer_count: 18,
        dispute_rate: 5.4,
        is_verified: false,
    },
];

type HubFilter = 'all' | 'verified' | 'pending';

export default function HubVerification({ hubs }: HubVerificationProps) {
    const [hubList, setHubList] = useState<AdminHubItem[]>(
        hubs ?? SAMPLE_HUBS
    );
    const [filter, setFilter] = useState<HubFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [feedback, setFeedback] = useState<string | null>(null);

    const pendingCount = useMemo(
        () => hubList.filter((h) => !h.is_verified).length,
        [hubList]
    );

    const avgDisputeRate = useMemo(() => {
        if (hubList.length === 0) {
            return 0;
        }
        return (
            hubList.reduce((sum, h) => sum + h.dispute_rate, 0) / hubList.length
        );
    }, [hubList]);

    const filteredHubs = useMemo(() => {
        return hubList.filter((hub) => {
            if (filter === 'verified' && !hub.is_verified) {
                return false;
            }
            if (filter === 'pending' && hub.is_verified) {
                return false;
            }
            if (searchQuery.trim() !== '') {
                const q = searchQuery.toLowerCase();
                return (
                    hub.hub_name.toLowerCase().includes(q) ||
                    hub.leader_name.toLowerCase().includes(q) ||
                    hub.address_text.toLowerCase().includes(q)
                );
            }
            return true;
        });
    }, [hubList, filter, searchQuery]);

    const toggleVerification = (hubId: string) => {
        setHubList((prev) =>
            prev.map((hub) => {
                if (hub.id !== hubId) {
                    return hub;
                }
                const nextStatus = !hub.is_verified;
                setFeedback(
                    nextStatus
                        ? `${hub.hub_name} berhasil diverifikasi & diaktifkan.`
                        : `${hub.hub_name} dinonaktifkan sementara.`
                );
                return { ...hub, is_verified: nextStatus };
            })
        );
    };

    return (
        <AuthenticatedLayout title="Verifikasi Mitra Hub Gapoktan">
            <Head title="Verifikasi Hub" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* KPI Cards */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Total Mitra Hub Terdaftar
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {hubList.length} Hub
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Tersebar di sentra produksi hortikultura
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Menunggu Verifikasi / Nonaktif
                        </span>
                        <div className="mt-2 text-2xl font-bold text-amber-700 tabular-nums">
                            {pendingCount} Hub
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Membutuhkan audit legalitas &amp; rekening
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Rata-rata Dispute Rate
                        </span>
                        <div className="mt-2 text-2xl font-bold text-[#15803D] tabular-nums">
                            {avgDisputeRate.toFixed(2)}%
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Batas aman kualitas operasional &lt; 5.00%
                        </span>
                    </div>
                </div>

                {feedback && (
                    <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-4 py-3 text-xs text-[#15803D]">
                        {feedback}
                    </div>
                )}

                {/* Filter & Search */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="inline-flex p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: `Semua (${hubList.length})` },
                                {
                                    id: 'verified',
                                    label: `Terverifikasi (${hubList.length - pendingCount})`,
                                },
                                {
                                    id: 'pending',
                                    label: `Menunggu Review (${pendingCount})`,
                                },
                            ] as const
                        ).map((tab) => (
                            <button
                                key={tab.id}
                                type="button"
                                onClick={() => setFilter(tab.id)}
                                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                                    filter === tab.id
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
                            placeholder="Cari nama Hub, ketua, wilayah..."
                            className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-[#E5E7EB] rounded-lg focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                {/* Hub Table */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    <div className="overflow-x-auto">
                        <table className="w-full text-left border-collapse">
                            <thead>
                                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                    <th className="py-3 px-5 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                        Nama Mitra Hub &amp; Ketua
                                    </th>
                                    <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                        Wilayah &amp; Koordinat
                                    </th>
                                    <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                        Petani
                                    </th>
                                    <th className="py-3 px-4 text-[11px] font-semibold uppercase tracking-wider text-gray-500 text-right">
                                        Dispute Rate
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
                                {filteredHubs.map((hub) => {
                                    const isCritical = hub.dispute_rate > 5.0;
                                    const isWarning =
                                        hub.dispute_rate >= 2.0 &&
                                        hub.dispute_rate <= 5.0;

                                    return (
                                        <tr
                                            key={hub.id}
                                            className="hover:bg-[#F9FAFB] transition-colors"
                                        >
                                            <td className="py-4 px-5">
                                                <div className="text-sm font-medium text-gray-900">
                                                    {hub.hub_name}
                                                </div>
                                                <div className="text-xs text-gray-500 mt-0.5">
                                                    Ketua: {hub.leader_name} •{' '}
                                                    {hub.bank_code}{' '}
                                                    {hub.bank_account_number}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-xs text-gray-800">
                                                    {hub.address_text}
                                                </div>
                                                <div className="flex items-center gap-1 text-[11px] text-gray-500 tabular-nums mt-0.5">
                                                    <MapPin className="w-3 h-3" />
                                                    {hub.latitude},{' '}
                                                    {hub.longitude}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-right text-sm font-medium text-gray-900 tabular-nums whitespace-nowrap">
                                                {hub.farmer_count} Petani
                                            </td>
                                            <td className="py-4 px-4 text-right whitespace-nowrap">
                                                <span
                                                    className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
                                                        isCritical
                                                            ? 'text-[#B91C1C]'
                                                            : isWarning
                                                              ? 'text-amber-700'
                                                              : 'text-[#15803D]'
                                                    }`}
                                                >
                                                    {isCritical && (
                                                        <ShieldAlert className="w-3.5 h-3.5" />
                                                    )}
                                                    {hub.dispute_rate.toFixed(
                                                        2
                                                    )}
                                                    %
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                {hub.is_verified ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                                                        <CheckCircle2 className="w-3 h-3" />
                                                        Terverifikasi
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                                                        Menunggu Verifikasi
                                                    </span>
                                                )}
                                            </td>
                                            <td className="py-4 px-5 text-right whitespace-nowrap">
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        toggleVerification(
                                                            hub.id
                                                        )
                                                    }
                                                    className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                                                        hub.is_verified
                                                            ? 'border border-[#E5E7EB] bg-white text-gray-700 hover:bg-gray-50'
                                                            : 'bg-[#15803D] hover:bg-[#166534] text-white'
                                                    }`}
                                                >
                                                    {hub.is_verified
                                                        ? 'Nonaktifkan'
                                                        : 'Verifikasi & Aktifkan'}
                                                </button>
                                            </td>
                                        </tr>
                                    );
                                })}
                            </tbody>
                        </table>
                    </div>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
