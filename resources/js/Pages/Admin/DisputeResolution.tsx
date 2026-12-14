import { Head, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    Camera,
    CheckCircle2,
    Scale,
    ShieldCheck,
} from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { DisputeReasonCategory, DisputeStatus } from '@/types';

export interface AdminDisputeItem {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    buyer_business_name: string;
    farmer_name: string;
    hub_name: string;
    grand_total: number;
    max_refundable_amount: number;
    reason_category: DisputeReasonCategory;
    description: string;
    evidence_photo_url: string;
    qc_photo_url: string | null;
    qc_notes: string | null;
    qc_inspected_at: string | null;
    status: DisputeStatus;
    refund_amount_buyer: number;
    admin_notes: string | null;
    created_at: string;
}

interface DisputeResolutionProps {
    disputes?: AdminDisputeItem[];
}

const SAMPLE_DISPUTES: AdminDisputeItem[] = [
    {
        id: 'disp-1',
        order_code: 'TR-20261201-8X9A',
        commodity_name: 'Tomat Servo Grade A',
        quantity_kg: 200,
        buyer_business_name: 'Kopi Nusantara',
        farmer_name: 'Budi Santoso',
        hub_name: 'Gapoktan Tani Makmur',
        grand_total: 2300000,
        max_refundable_amount: 2200000,
        reason_category: 'DAMAGED_GOODS',
        description:
            'Klaim Buyer: Sekitar 20 kg tomat pada lapisan krat terbawah mengalami memar akibat guncangan selama pengiriman.',
        evidence_photo_url:
            'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        qc_photo_url:
            'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
        qc_notes:
            '200 kg Tomat Servo lolos sortir visual Grade A, dikemas dalam 8 krat plastik berventilasi.',
        qc_inspected_at: '2026-12-01T06:30:00Z',
        status: 'PENDING_REVIEW',
        refund_amount_buyer: 0,
        admin_notes: null,
        created_at: '2026-12-01T11:15:00Z',
    },
    {
        id: 'disp-2',
        order_code: 'TR-20261128-44K2',
        commodity_name: 'Cabai Keriting Merah',
        quantity_kg: 100,
        buyer_business_name: 'Resto Sunda Rasa',
        farmer_name: 'Slamet Riyadi',
        hub_name: 'Gapoktan Subur Rahayu',
        grand_total: 3500000,
        max_refundable_amount: 3400000,
        reason_category: 'QUANTITY_SHORTAGE',
        description:
            'Selisih timbangan ulang saat bongkar muat sebesar 4 kg dari kontrak 100 kg.',
        evidence_photo_url:
            'https://images.unsplash.com/photo-1588252303782-cb80119abd6d?auto=format&fit=crop&w=800&q=80',
        qc_photo_url:
            'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=800&q=80',
        qc_notes: 'Timbangan digital Hub menunjukkan 100.4 kg nett Grade A.',
        qc_inspected_at: '2026-11-28T07:00:00Z',
        status: 'RESOLVED_REFUND',
        refund_amount_buyer: 140000,
        admin_notes: 'Disetujui partial refund 4 kg sesuai bukti timbang ulang.',
        created_at: '2026-11-28T13:10:00Z',
    },
];

const REASON_LABELS: Record<DisputeReasonCategory, string> = {
    QUALITY_MISMATCH: 'Kualitas Tidak Sesuai',
    QUANTITY_SHORTAGE: 'Kekurangan Kuantitas',
    DAMAGED_GOODS: 'Barang Rusak / Memar',
    LATE_DELIVERY: 'Keterlambatan Pengiriman',
};

const DISPUTE_STATUS_BADGE: Record<
    DisputeStatus,
    { label: string; className: string }
> = {
    PENDING_REVIEW: {
        label: 'Menunggu Mediasi',
        className: 'bg-amber-50 text-amber-800 border-amber-200',
    },
    RESOLVED_REFUND: {
        label: 'Partial Refund',
        className: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
    },
    RESOLVED_REJECTED: {
        label: 'Ditolak (Cair Penuh)',
        className: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
    },
};

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateTimeId(dateString: string | null): string {
    if (!dateString) {
        return '-';
    }
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
    }).format(new Date(dateString));
}

export default function DisputeResolution({
    disputes,
}: DisputeResolutionProps) {
    const disputeList = disputes ?? SAMPLE_DISPUTES;
    const [selectedId, setSelectedId] = useState<string>(
        disputeList[0]?.id ?? ''
    );

    const activeDispute = useMemo(
        () =>
            disputeList.find((item) => item.id === selectedId) ??
            disputeList[0],
        [disputeList, selectedId]
    );

    const defaultRefund = activeDispute
        ? Math.round(activeDispute.grand_total * 0.1)
        : 0;

    const { data, setData, post, processing, errors, setError, clearErrors } =
        useForm({
            decision: 'RESOLVED_REFUND' as
                | 'RESOLVED_REFUND'
                | 'RESOLVED_REJECTED',
            refund_amount_buyer: defaultRefund,
            admin_notes: '',
        });

    const handleSelectDispute = (item: AdminDisputeItem) => {
        setSelectedId(item.id);
        clearErrors();
        setData({
            decision: 'RESOLVED_REFUND',
            refund_amount_buyer: Math.round(item.grand_total * 0.1),
            admin_notes: item.admin_notes ?? '',
        });
    };

    const remainingEscrowAfterRefund = useMemo(() => {
        if (!activeDispute) {
            return 0;
        }
        if (data.decision === 'RESOLVED_REJECTED') {
            return activeDispute.max_refundable_amount;
        }
        return Math.max(
            0,
            activeDispute.max_refundable_amount -
                Number(data.refund_amount_buyer || 0)
        );
    }, [activeDispute, data.decision, data.refund_amount_buyer]);

    const submitDecision = (e: FormEvent) => {
        e.preventDefault();
        if (!activeDispute) {
            return;
        }

        if (data.decision === 'RESOLVED_REFUND') {
            const refund = Number(data.refund_amount_buyer || 0);
            if (refund <= 0) {
                setError(
                    'refund_amount_buyer',
                    'Nominal refund harus lebih besar dari Rp 0.'
                );
                return;
            }
            if (refund >= activeDispute.max_refundable_amount) {
                setError(
                    'refund_amount_buyer',
                    'Nominal refund harus lebih kecil dari total escrow Petani dan Hub.'
                );
                return;
            }
        }

        post(`/admin/disputes/${activeDispute.id}/resolve`, {
            preserveScroll: true,
        });
    };

    return (
        <AuthenticatedLayout title="Moderasi & Resolusi Sengketa">
            <Head title="Resolusi Sengketa" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Dispute Selector Strip */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {disputeList.map((item) => {
                        const isSelected = activeDispute?.id === item.id;
                        const badge = DISPUTE_STATUS_BADGE[item.status];
                        return (
                            <button
                                key={item.id}
                                type="button"
                                onClick={() => handleSelectDispute(item)}
                                className={`text-left bg-white border rounded-lg p-4 transition-colors cursor-pointer ${
                                    isSelected
                                        ? 'border-[#15803D] ring-1 ring-[#15803D]'
                                        : 'border-[#E5E7EB] hover:border-gray-300'
                                }`}
                            >
                                <div className="flex items-center justify-between gap-2">
                                    <span className="font-mono text-xs font-semibold text-gray-900 tabular-nums">
                                        {item.order_code}
                                    </span>
                                    <span
                                        className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                                    >
                                        {badge.label}
                                    </span>
                                </div>
                                <div className="mt-2 text-sm font-semibold text-gray-900">
                                    {item.commodity_name} ({item.quantity_kg} kg)
                                </div>
                                <div className="mt-1 text-xs text-gray-500">
                                    {item.buyer_business_name} vs {item.hub_name}
                                </div>
                            </button>
                        );
                    })}
                </div>

                {activeDispute && (
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-6">
                        {/* Claim Summary */}
                        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                            <div className="space-y-1">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="inline-flex items-center gap-1 rounded bg-[#FEF2F2] border border-[#FECACA] px-2 py-0.5 text-[11px] font-semibold text-[#B91C1C]">
                                        <AlertTriangle className="w-3 h-3" />
                                        {
                                            REASON_LABELS[
                                                activeDispute.reason_category
                                            ]
                                        }
                                    </span>
                                    <span className="text-xs text-gray-500">
                                        Diajukan:{' '}
                                        {formatDateTimeId(
                                            activeDispute.created_at
                                        )}
                                    </span>
                                </div>
                                <p className="text-sm text-gray-800 leading-relaxed">
                                    {activeDispute.description}
                                </p>
                            </div>

                            <div className="lg:border-l lg:border-[#E5E7EB] lg:pl-5 shrink-0">
                                <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                                    Nilai Escrow Petani + Hub
                                </span>
                                <div className="text-lg font-bold text-gray-900 tabular-nums mt-0.5">
                                    {formatRupiah(
                                        activeDispute.max_refundable_amount
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* 2-Column Photo Comparison: QC Hub vs Buyer Complaint */}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                            {/* Column 1: QC Hub */}
                            <div className="border border-[#E5E7EB] rounded-lg overflow-hidden bg-white">
                                <div className="px-4 py-3 bg-[#F9FAFB] border-b border-[#E5E7EB] flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-gray-900">
                                        <CheckCircle2 className="w-4 h-4 text-[#15803D]" />
                                        Bukti QC Hub ({activeDispute.hub_name})
                                    </span>
                                    <span className="text-[11px] text-gray-500 tabular-nums">
                                        {formatDateTimeId(
                                            activeDispute.qc_inspected_at
                                        )}
                                    </span>
                                </div>
                                <div className="h-56 bg-gray-100 flex items-center justify-center overflow-hidden">
                                    {activeDispute.qc_photo_url ? (
                                        <img
                                            src={activeDispute.qc_photo_url}
                                            alt="Foto Bukti QC Hub"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-xs text-gray-400 flex flex-col items-center gap-1">
                                            <Camera className="w-5 h-5" />
                                            <span>Tidak ada foto QC</span>
                                        </div>
                                    )}
                                </div>
                                <div className="p-3.5 text-xs text-gray-600">
                                    <strong className="text-gray-900">
                                        Catatan QC:
                                    </strong>{' '}
                                    {activeDispute.qc_notes ??
                                        'Tidak ada catatan tambahan.'}
                                </div>
                            </div>

                            {/* Column 2: Buyer Complaint */}
                            <div className="border border-[#E5E7EB] rounded-lg overflow-hidden bg-white">
                                <div className="px-4 py-3 bg-[#FEF2F2]/60 border-b border-[#E5E7EB] flex items-center justify-between">
                                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B91C1C]">
                                        <AlertTriangle className="w-4 h-4" />
                                        Bukti Komplain Buyer (
                                        {activeDispute.buyer_business_name})
                                    </span>
                                    <span className="text-[11px] text-gray-500 tabular-nums">
                                        {formatDateTimeId(
                                            activeDispute.created_at
                                        )}
                                    </span>
                                </div>
                                <div className="h-56 bg-gray-100 flex items-center justify-center overflow-hidden">
                                    <img
                                        src={activeDispute.evidence_photo_url}
                                        alt="Foto Bukti Komplain Buyer"
                                        className="w-full h-full object-cover"
                                    />
                                </div>
                                <div className="p-3.5 text-xs text-gray-600">
                                    <strong className="text-gray-900">
                                        Klaim Buyer:
                                    </strong>{' '}
                                    {activeDispute.description}
                                </div>
                            </div>
                        </div>

                        {/* Mediation Decision Panel */}
                        <form
                            onSubmit={submitDecision}
                            className="border-t border-[#E5E7EB] pt-6 space-y-5"
                        >
                            <div className="flex items-center gap-2">
                                <Scale className="w-4 h-4 text-[#15803D]" />
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Keputusan Mediasi Admin
                                </h3>
                            </div>

                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                <button
                                    type="button"
                                    disabled={
                                        activeDispute.status !==
                                        'PENDING_REVIEW'
                                    }
                                    onClick={() => {
                                        clearErrors();
                                        setData('decision', 'RESOLVED_REFUND');
                                    }}
                                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                                        data.decision === 'RESOLVED_REFUND'
                                            ? 'border-[#15803D] bg-[#F0FDF4]'
                                            : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                                    }`}
                                >
                                    <div className="text-xs font-semibold text-gray-900">
                                        Partial Refund ke Buyer
                                    </div>
                                    <p className="mt-1 text-xs text-gray-600">
                                        Kembalikan sebagian dana ke pembeli dan
                                        cairkan sisa escrow secara proporsional
                                        ke Petani &amp; Hub.
                                    </p>
                                </button>

                                <button
                                    type="button"
                                    disabled={
                                        activeDispute.status !==
                                        'PENDING_REVIEW'
                                    }
                                    onClick={() => {
                                        clearErrors();
                                        setData(
                                            'decision',
                                            'RESOLVED_REJECTED'
                                        );
                                    }}
                                    className={`text-left p-4 rounded-lg border transition-colors cursor-pointer disabled:opacity-60 ${
                                        data.decision === 'RESOLVED_REJECTED'
                                            ? 'border-[#15803D] bg-[#F0FDF4]'
                                            : 'border-[#E5E7EB] bg-white hover:bg-[#F9FAFB]'
                                    }`}
                                >
                                    <div className="text-xs font-semibold text-gray-900">
                                        Tolak Komplain (Pencairan Penuh)
                                    </div>
                                    <p className="mt-1 text-xs text-gray-600">
                                        Komplain ditolak. 100% hak Petani &amp;
                                        komisi Hub dicairkan penuh dari escrow
                                        Xendit.
                                    </p>
                                </button>
                            </div>

                            {data.decision === 'RESOLVED_REFUND' && (
                                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 space-y-3">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <label
                                            htmlFor="refund_amount_buyer"
                                            className="text-xs font-medium text-gray-700"
                                        >
                                            Nominal Partial Refund Buyer (Rp)
                                        </label>
                                        <div className="flex items-center gap-1.5">
                                            {[0.1, 0.25, 0.5].map((ratio) => (
                                                <button
                                                    key={ratio}
                                                    type="button"
                                                    disabled={
                                                        activeDispute.status !==
                                                        'PENDING_REVIEW'
                                                    }
                                                    onClick={() =>
                                                        setData(
                                                            'refund_amount_buyer',
                                                            Math.round(
                                                                activeDispute.grand_total *
                                                                    ratio
                                                            )
                                                        )
                                                    }
                                                    className="px-2 py-0.5 rounded border border-[#E5E7EB] bg-white text-[11px] font-medium text-gray-700 hover:border-[#15803D] cursor-pointer"
                                                >
                                                    {Math.round(ratio * 100)}%
                                                </button>
                                            ))}
                                        </div>
                                    </div>

                                    <input
                                        id="refund_amount_buyer"
                                        type="number"
                                        min={1000}
                                        max={
                                            activeDispute.max_refundable_amount -
                                            1
                                        }
                                        disabled={
                                            activeDispute.status !==
                                            'PENDING_REVIEW'
                                        }
                                        value={data.refund_amount_buyer}
                                        onChange={(e) => {
                                            clearErrors('refund_amount_buyer');
                                            setData(
                                                'refund_amount_buyer',
                                                Number(e.target.value)
                                            );
                                        }}
                                        className="w-full h-10 px-3 text-sm font-semibold bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.refund_amount_buyer && (
                                        <p className="text-xs text-red-600">
                                            {errors.refund_amount_buyer}
                                        </p>
                                    )}

                                    <div className="text-xs text-gray-600 flex justify-between pt-1">
                                        <span>
                                            Sisa dicairkan ke Petani &amp; Hub:
                                        </span>
                                        <strong className="text-[#15803D] tabular-nums">
                                            {formatRupiah(
                                                remainingEscrowAfterRefund
                                            )}
                                        </strong>
                                    </div>
                                </div>
                            )}

                            <div>
                                <label
                                    htmlFor="admin_notes"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Catatan Keputusan Mediasi
                                </label>
                                <textarea
                                    id="admin_notes"
                                    rows={2}
                                    disabled={
                                        activeDispute.status !==
                                        'PENDING_REVIEW'
                                    }
                                    value={data.admin_notes}
                                    onChange={(e) =>
                                        setData('admin_notes', e.target.value)
                                    }
                                    placeholder="Tuliskan dasar pertimbangan keputusan mediasi..."
                                    className="mt-1.5 block w-full p-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                            </div>

                            {activeDispute.status === 'PENDING_REVIEW' ? (
                                <div className="flex justify-end">
                                    <button
                                        type="submit"
                                        disabled={processing}
                                        className="inline-flex items-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-xs font-medium text-white disabled:opacity-50 cursor-pointer"
                                    >
                                        <ShieldCheck className="w-4 h-4" />
                                        {processing
                                            ? 'Memproses...'
                                            : 'Tetapkan Keputusan & Proses Escrow'}
                                    </button>
                                </div>
                            ) : (
                                <div className="rounded-md bg-[#F9FAFB] border border-[#E5E7EB] px-4 py-3 text-xs text-gray-600">
                                    Sengketa ini sudah diselesaikan dengan
                                    status{' '}
                                    <strong className="text-gray-900">
                                        {
                                            DISPUTE_STATUS_BADGE[
                                                activeDispute.status
                                            ].label
                                        }
                                    </strong>
                                    .
                                </div>
                            )}
                        </form>
                    </div>
                )}
            </div>
        </AuthenticatedLayout>
    );
}
