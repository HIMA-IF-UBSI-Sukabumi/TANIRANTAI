import { Head, router } from '@inertiajs/react';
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
    verification_status: 'pending' | 'approved' | 'rejected';
    verification_note: string | null;
}

interface HubVerificationProps {
    hubs: AdminHubItem[];
}

type HubFilter = 'all' | 'approved' | 'pending' | 'rejected';

export default function HubVerification({ hubs }: HubVerificationProps) {
    const [filter, setFilter] = useState<HubFilter>('all');
    const [searchQuery, setSearchQuery] = useState('');
    const [processingId, setProcessingId] = useState<string | null>(null);
    const [verificationNotes, setVerificationNotes] = useState<Record<string, string>>({});

    const pendingCount = useMemo(
        () => hubs.filter((hub) => hub.verification_status === 'pending').length,
        [hubs]
    );
    const approvedCount = hubs.filter((hub) => hub.verification_status === 'approved').length;
    const rejectedCount = hubs.filter((hub) => hub.verification_status === 'rejected').length;

    const avgDisputeRate = useMemo(() => {
        if (hubs.length === 0) {
            return 0;
        }
        return hubs.reduce((sum, h) => sum + h.dispute_rate, 0) / hubs.length;
    }, [hubs]);

    const filteredHubs = useMemo(() => {
        return hubs.filter((hub) => {
            if (filter !== 'all' && hub.verification_status !== filter) {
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
    }, [hubs, filter, searchQuery]);

    const reviewHub = (hubId: string, decision: 'approve' | 'reject') => {
        setProcessingId(hubId);
        router.patch(
            `/admin/hubs/${hubId}/verify`,
            {
                decision,
                verification_note:
                    decision === 'reject' ? verificationNotes[hubId] ?? '' : null,
            },
            {
                preserveScroll: true,
                onFinish: () => setProcessingId(null),
            }
        );
    };

    return (
        <AuthenticatedLayout title="Verifikasi Mitra Hub Gapoktan">
            <Head title="Verifikasi Hub" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Total Mitra Hub Terdaftar
                        </span>
                        <div className="mt-2 text-2xl font-bold text-gray-900 tabular-nums">
                            {hubs.length} Hub
                        </div>
                        <span className="mt-1 block text-xs text-gray-500">
                            Tersebar di sentra produksi hortikultura
                        </span>
                    </div>

                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5">
                        <span className="text-xs font-medium text-gray-500">
                            Menunggu Verifikasi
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

                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="inline-flex p-1 bg-[#F3F4F6] border border-[#E5E7EB] rounded-lg self-start">
                        {(
                            [
                                { id: 'all', label: `Semua (${hubs.length})` },
                                {
                                    id: 'approved',
                                    label: `Terverifikasi (${approvedCount})`,
                                },
                                {
                                    id: 'pending',
                                    label: `Menunggu Review (${pendingCount})`,
                                },
                                {
                                    id: 'rejected',
                                    label: `Ditolak (${rejectedCount})`,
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
                            placeholder="Cari nama hub / penanggung jawab..."
                            className="w-full h-9 pl-9 pr-3 text-sm bg-white border border-[#E5E7EB] rounded-md focus:border-[#15803D] focus:outline-none"
                        />
                    </div>
                </div>

                <div className="bg-white border border-[#E5E7EB] rounded-lg overflow-hidden">
                    <div className="px-6 py-5 border-b border-[#E5E7EB] flex items-center justify-between gap-3">
                        <div>
                            <h2 className="text-base font-semibold text-gray-900">
                                Daftar Mitra Gapoktan Hub
                            </h2>
                            <p className="mt-1 text-sm text-gray-500">
                                Verifikasi legalitas dan rekening pencairan sebelum
                                hub dapat menerima alokasi pre-order.
                            </p>
                        </div>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                            <thead>
                                <tr className="bg-[#F9FAFB] border-b border-[#E5E7EB]">
                                    <th className="text-left py-3 px-5 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Nama Hub &amp; Penanggung Jawab
                                    </th>
                                    <th className="text-left py-3 px-4 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Lokasi &amp; Rekening
                                    </th>
                                    <th className="text-center py-3 px-4 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Petani Binaan
                                    </th>
                                    <th className="text-center py-3 px-4 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Dispute Rate
                                    </th>
                                    <th className="text-center py-3 px-4 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Status
                                    </th>
                                    <th className="text-right py-3 px-5 font-medium text-gray-500 text-xs uppercase tracking-wider">
                                        Aksi
                                    </th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-[#E5E7EB]">
                                {filteredHubs.length === 0 ? (
                                    <tr>
                                        <td
                                            colSpan={6}
                                            className="py-10 text-center text-sm text-gray-500"
                                        >
                                            Tidak ada hub yang cocok dengan filter.
                                        </td>
                                    </tr>
                                ) : null}
                                {filteredHubs.map((hub) => {
                                    const isHighRisk = hub.dispute_rate > 5;
                                    return (
                                        <tr
                                            key={hub.id}
                                            className="hover:bg-gray-50 transition-colors"
                                        >
                                            <td className="py-4 px-5">
                                                <div className="font-semibold text-gray-900">
                                                    {hub.hub_name}
                                                </div>
                                                <div className="mt-0.5 text-xs text-gray-500">
                                                    {hub.leader_name}
                                                </div>
                                                {hub.verification_note && (
                                                    <p className="mt-2 max-w-xs text-xs text-red-700">
                                                        Catatan Admin: {hub.verification_note}
                                                    </p>
                                                )}
                                            </td>
                                            <td className="py-4 px-4">
                                                <div className="text-xs text-gray-700 flex items-start gap-1.5 max-w-[240px]">
                                                    <MapPin className="w-3.5 h-3.5 text-gray-400 shrink-0 mt-0.5" />
                                                    <span>{hub.address_text}</span>
                                                </div>
                                                <div className="mt-1 text-[11px] text-gray-500 font-mono tabular-nums">
                                                    {hub.bank_code} • {hub.bank_account_number}
                                                </div>
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <span className="font-semibold text-gray-900 tabular-nums">
                                                    {hub.farmer_count}
                                                </span>
                                                <span className="text-xs text-gray-500">
                                                    {' '}
                                                    petani
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                <span
                                                    className={`inline-flex items-center gap-1 font-medium tabular-nums ${
                                                        isHighRisk
                                                            ? 'text-[#B91C1C]'
                                                            : 'text-gray-900'
                                                    }`}
                                                >
                                                    {isHighRisk && (
                                                        <ShieldAlert className="w-3.5 h-3.5" />
                                                    )}
                                                    {hub.dispute_rate.toFixed(2)}%
                                                </span>
                                            </td>
                                            <td className="py-4 px-4 text-center whitespace-nowrap">
                                                {hub.verification_status === 'approved' ? (
                                                    <span className="inline-flex items-center gap-1 rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2.5 py-0.5 text-[11px] font-medium text-[#15803D]">
                                                        <CheckCircle2 className="w-3 h-3" />
                                                        Terverifikasi
                                                    </span>
                                                ) : hub.verification_status === 'rejected' ? (
                                                    <span className="inline-flex items-center rounded-full border border-red-200 bg-red-50 px-2.5 py-0.5 text-[11px] font-medium text-red-800">
                                                        Ditolak
                                                    </span>
                                                ) : (
                                                    <span className="inline-flex items-center rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-[11px] font-medium text-amber-800">
                                                        Menunggu Verifikasi
                                                    </span>
                                                )}
                                            </td>
                                            <td className="min-w-64 space-y-2 px-5 py-4">
                                                <input
                                                    aria-label={`Catatan penolakan ${hub.hub_name}`}
                                                    value={verificationNotes[hub.id] ?? ''}
                                                    onChange={(event) => setVerificationNotes({
                                                        ...verificationNotes,
                                                        [hub.id]: event.target.value,
                                                    })}
                                                    placeholder="Catatan penolakan (opsional)"
                                                    className="h-9 w-full rounded-md border border-[#D1D5DB] px-2 text-xs"
                                                />
                                                <div className="flex justify-end gap-2">
                                                    <button
                                                        type="button"
                                                        disabled={processingId === hub.id}
                                                        onClick={() => reviewHub(hub.id, 'reject')}
                                                        className="rounded-md border border-red-200 px-2.5 py-1.5 text-xs font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
                                                    >
                                                        Tolak
                                                    </button>
                                                    <button
                                                        type="button"
                                                        disabled={processingId === hub.id}
                                                        onClick={() => reviewHub(hub.id, 'approve')}
                                                        className="rounded-md bg-[#15803D] px-2.5 py-1.5 text-xs font-medium text-white hover:bg-[#166534] disabled:opacity-50"
                                                    >
                                                        {processingId === hub.id ? 'Memproses...' : 'Verifikasi'}
                                                    </button>
                                                </div>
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
