import { Head, Link, useForm } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    Camera,
    Check,
    Clock,
    MapPin,
    ShieldCheck,
    X,
} from 'lucide-react';
import { FormEvent, useEffect, useMemo, useState } from 'react';
import ImageUploader from '@/Components/ImageUploader';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { DisputeReasonCategory, PreOrderStatus } from '@/types';

export interface BuyerOrderDetailData {
    id: string;
    order_code: string;
    commodity_name: string;
    hub_name: string;
    farmer_name: string;
    quantity_kg: number;
    total_farmer_amount: number;
    total_hub_fee: number;
    total_platform_fee: number;
    grand_total: number;
    status: PreOrderStatus;
    xendit_invoice_id: string | null;
    xendit_payment_url: string | null;
    delivered_at: string | null;
    completed_at: string | null;
    qc_report: {
        gross_weight_kg: number;
        grade_a_weight_kg: number;
        grade_b_weight_kg: number;
        reject_weight_kg: number;
        qc_photo_url: string;
        inspection_notes: string | null;
        inspected_at: string;
    } | null;
    delivery_proof: {
        courier_name: string;
        recipient_name: string;
        pod_photo_url: string;
        latitude: string;
        longitude: string;
        received_at: string;
    } | null;
}

interface OrderDetailProps {
    orderId: string;
    order?: BuyerOrderDetailData;
}

const SAMPLE_ORDER_DETAIL: BuyerOrderDetailData = {
    id: 'sample-order-1',
    order_code: 'TR-20261201-8X9A',
    commodity_name: 'Tomat Servo Grade A',
    hub_name: 'Gapoktan Tani Makmur',
    farmer_name: 'Budi Santoso',
    quantity_kg: 200,
    total_farmer_amount: 2000000,
    total_hub_fee: 200000,
    total_platform_fee: 100000,
    grand_total: 2300000,
    status: 'DELIVERED',
    xendit_invoice_id: 'INV-XND-88912',
    xendit_payment_url: null,
    delivered_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    completed_at: null,
    qc_report: {
        gross_weight_kg: 205.5,
        grade_a_weight_kg: 200.0,
        grade_b_weight_kg: 4.0,
        reject_weight_kg: 1.5,
        qc_photo_url:
            'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=800&q=80',
        inspection_notes:
            'Kematangan merata 85%, kemasan krat plastik berventilasi.',
        inspected_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
    },
    delivery_proof: {
        courier_name: 'Armada Hub Gapoktan (D 8412 XY)',
        recipient_name: 'Rina Wijaya (PIC Kopi Nusantara)',
        pod_photo_url:
            'https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&w=800&q=80',
        latitude: '-6.91750000',
        longitude: '107.60910000',
        received_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    },
};

const SUPPLY_CHAIN_STEPS: { key: PreOrderStatus; label: string }[] = [
    { key: 'PRE_ORDERED', label: 'Dibayar' },
    { key: 'HARVESTED', label: 'Dipanen' },
    { key: 'QC_VERIFIED', label: 'Lolos QC Hub' },
    { key: 'IN_TRANSIT', label: 'Dikirim' },
    { key: 'DELIVERED', label: 'Tiba di Lokasi' },
    { key: 'COMPLETED', label: 'Selesai' },
];

const DISPUTE_REASONS: { value: DisputeReasonCategory; label: string }[] = [
    { value: 'QUALITY_MISMATCH', label: 'Kualitas Tidak Sesuai Standar QC' },
    { value: 'QUANTITY_SHORTAGE', label: 'Kekurangan Berat / Kuantitas' },
    { value: 'DAMAGED_GOODS', label: 'Barang Rusak / Busuk Saat Tiba' },
    { value: 'LATE_DELIVERY', label: 'Keterlambatan Pengiriman Ekstrem' },
];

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

function getStepIndex(status: PreOrderStatus): number {
    switch (status) {
        case 'PENDING_PAYMENT':
        case 'CANCELLED':
            return -1;
        case 'PRE_ORDERED':
            return 0;
        case 'HARVESTED':
            return 1;
        case 'QC_VERIFIED':
            return 2;
        case 'IN_TRANSIT':
            return 3;
        case 'DELIVERED':
        case 'DISPUTED':
            return 4;
        case 'COMPLETED':
            return 5;
        default:
            return 0;
    }
}

export default function OrderDetail({ orderId, order }: OrderDetailProps) {
    const initialOrder: BuyerOrderDetailData = order ?? {
        ...SAMPLE_ORDER_DETAIL,
        id: orderId,
    };

    const [localStatus, setLocalStatus] = useState<PreOrderStatus>(
        initialOrder.status
    );
    const [actionFeedback, setActionFeedback] = useState<string | null>(null);
    const [showConfirmModal, setShowConfirmModal] = useState(false);
    const [showDisputeModal, setShowDisputeModal] = useState(false);
    const [remainingSeconds, setRemainingSeconds] = useState<number>(0);

    const disputeForm = useForm({
        reason_category: 'QUALITY_MISMATCH' as DisputeReasonCategory,
        description: '',
        evidence_photo: null as File | null,
    });

    const deadlineMs = useMemo(() => {
        if (!initialOrder.delivered_at) {
            return null;
        }
        return new Date(initialOrder.delivered_at).getTime() + 12 * 3600 * 1000;
    }, [initialOrder.delivered_at]);

    useEffect(() => {
        if (!deadlineMs || localStatus !== 'DELIVERED') {
            setRemainingSeconds(0);
            return;
        }

        const updateCountdown = () => {
            const diffSec = Math.max(
                0,
                Math.floor((deadlineMs - Date.now()) / 1000)
            );
            setRemainingSeconds(diffSec);
        };

        updateCountdown();
        const timer = setInterval(updateCountdown, 1000);

        return () => clearInterval(timer);
    }, [deadlineMs, localStatus]);

    const countdownDisplay = useMemo(() => {
        const hrs = Math.floor(remainingSeconds / 3600);
        const mins = Math.floor((remainingSeconds % 3600) / 60);
        const secs = remainingSeconds % 60;
        return `${String(hrs).padStart(2, '0')} jam ${String(mins).padStart(2, '0')} menit ${String(secs).padStart(2, '0')} detik`;
    }, [remainingSeconds]);

    const activeStepIndex = getStepIndex(localStatus);

    const handleConfirmReceived = () => {
        setLocalStatus('COMPLETED');
        setShowConfirmModal(false);
        setActionFeedback(
            'Penerimaan barang dikonfirmasi sesuai. Dana escrow siap dicairkan ke Petani & Hub Gapoktan.'
        );
    };

    const handleDisputeSubmit = (e: FormEvent) => {
        e.preventDefault();
        if (!disputeForm.data.evidence_photo) {
            disputeForm.setError(
                'evidence_photo',
                'Foto bukti komplain wajib diunggah.'
            );
            return;
        }
        setLocalStatus('DISPUTED');
        setShowDisputeModal(false);
        setActionFeedback(
            'Komplain berhasil diajukan. Pencairan dana escrow ditahan sementara untuk peninjauan Admin.'
        );
    };

    return (
        <AuthenticatedLayout title={`Detail Pesanan ${initialOrder.order_code}`}>
            <Head title={`Detail ${initialOrder.order_code}`} />

            <div className="max-w-[1080px] mx-auto space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/buyer/orders"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Pesanan Saya
                    </Link>

                    <StatusBadge status={localStatus} variant="order" size="md" />
                </div>

                {actionFeedback && (
                    <div className="rounded-lg border border-[#DCFCE7] bg-[#F0FDF4] px-4 py-3 text-xs text-[#15803D]">
                        {actionFeedback}
                    </div>
                )}

                {/* 1. 6-Stage Supply Chain Stepper */}
                <section className="bg-white border border-[#E5E7EB] rounded-lg p-6">
                    <div className="flex items-center justify-between mb-6">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Pelacakan 6 Tahap Rantai Pasok
                        </span>
                        <span className="text-xs text-gray-500 tabular-nums">
                            Kode: {initialOrder.order_code}
                        </span>
                    </div>

                    <div className="overflow-x-auto pb-1">
                        <div className="min-w-[680px] flex items-center justify-between relative">
                            <div className="absolute top-4 left-10 right-10 h-0.5 bg-[#E5E7EB]">
                                <div
                                    className="h-full bg-[#15803D] transition-all duration-300"
                                    style={{
                                        width:
                                            activeStepIndex <= 0
                                                ? '0%'
                                                : `${Math.min(100, (activeStepIndex / 5) * 100)}%`,
                                    }}
                                />
                            </div>

                            {SUPPLY_CHAIN_STEPS.map((step, index) => {
                                const isCompleted = index < activeStepIndex || (index === 5 && localStatus === 'COMPLETED');
                                const isCurrent = index === activeStepIndex && localStatus !== 'COMPLETED';

                                return (
                                    <div
                                        key={step.key}
                                        className="relative z-10 flex flex-col items-center text-center w-28"
                                    >
                                        <div
                                            className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${
                                                isCompleted
                                                    ? 'bg-[#15803D] border-[#15803D] text-white'
                                                    : isCurrent
                                                      ? 'bg-[#F0FDF4] border-[#15803D] text-[#15803D]'
                                                      : 'bg-white border-[#D1D5DB] text-gray-400'
                                            }`}
                                        >
                                            {isCompleted ? (
                                                <Check className="w-4 h-4" />
                                            ) : (
                                                <span
                                                    className={`w-2 h-2 rounded-full ${
                                                        isCurrent
                                                            ? 'bg-[#15803D]'
                                                            : 'bg-gray-300'
                                                    }`}
                                                />
                                            )}
                                        </div>
                                        <span
                                            className={`mt-2 text-xs font-medium ${
                                                isCompleted || isCurrent
                                                    ? 'text-gray-900'
                                                    : 'text-gray-400'
                                            }`}
                                        >
                                            {step.label}
                                        </span>
                                    </div>
                                );
                            })}
                        </div>
                    </div>
                </section>

                {/* 2. 12-Hour Verification Banner */}
                {localStatus === 'DELIVERED' && (
                    <section className="border border-amber-300 bg-amber-50 rounded-lg p-5 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
                        <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-lg bg-amber-100 border border-amber-200 text-amber-800 flex items-center justify-center shrink-0 mt-0.5">
                                <Clock className="w-4 h-4" />
                            </div>
                            <div>
                                <h2 className="text-sm font-semibold text-amber-950">
                                    Jendela Verifikasi &amp; Komplain 12 Jam
                                </h2>
                                <p className="mt-1 text-xs text-amber-900 leading-relaxed">
                                    Sisa waktu:{' '}
                                    <span className="font-bold underline tabular-nums">
                                        {countdownDisplay}
                                    </span>
                                    . Dana escrow{' '}
                                    <span className="font-semibold tabular-nums">
                                        {formatRupiah(initialOrder.grand_total)}
                                    </span>{' '}
                                    akan cair otomatis jika tidak ada komplain
                                    setelah batas 12 jam.
                                </p>
                            </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                            <button
                                type="button"
                                onClick={() => setShowDisputeModal(true)}
                                className="inline-flex items-center gap-1.5 rounded-md border border-red-300 bg-white hover:bg-red-50 px-3.5 py-2 text-xs font-medium text-[#B91C1C] cursor-pointer"
                            >
                                <AlertTriangle className="w-3.5 h-3.5" />
                                Ajukan Komplain
                            </button>
                            <button
                                type="button"
                                onClick={() => setShowConfirmModal(true)}
                                className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                            >
                                <ShieldCheck className="w-3.5 h-3.5" />
                                Konfirmasi Barang Sesuai
                            </button>
                        </div>
                    </section>
                )}

                {/* 3. 2-Column Comparison Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                    {/* Left: QC Hub vs POD Photo Comparison */}
                    <section className="lg:col-span-7 bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-5">
                        <div className="border-b border-[#F3F4F6] pb-3">
                            <h3 className="text-base font-semibold text-gray-900">
                                Perbandingan Foto QC Hub vs POD Pengiriman
                            </h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Verifikasi kesesuaian kondisi barang saat sortir
                                di Gapoktan Hub dan saat tiba di outlet Anda.
                            </p>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            {/* QC Hub Photo */}
                            <div className="border border-[#E5E7EB] rounded-lg overflow-hidden bg-[#F9FAFB]">
                                <div className="h-44 bg-gray-100 flex items-center justify-center overflow-hidden">
                                    {initialOrder.qc_report?.qc_photo_url ? (
                                        <img
                                            src={
                                                initialOrder.qc_report
                                                    .qc_photo_url
                                            }
                                            alt="Foto QC Gapoktan Hub"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-xs text-gray-400 flex flex-col items-center gap-1">
                                            <Camera className="w-5 h-5" />
                                            <span>Belum ada foto QC</span>
                                        </div>
                                    )}
                                </div>
                                <div className="p-3.5 space-y-1.5 text-xs">
                                    <div className="font-semibold text-gray-900">
                                        1. Foto QC Gapoktan Hub
                                    </div>
                                    {initialOrder.qc_report ? (
                                        <>
                                            <div className="text-gray-600 tabular-nums">
                                                Kotor:{' '}
                                                {
                                                    initialOrder.qc_report
                                                        .gross_weight_kg
                                                }{' '}
                                                kg • Grade A:{' '}
                                                {
                                                    initialOrder.qc_report
                                                        .grade_a_weight_kg
                                                }{' '}
                                                kg
                                            </div>
                                            <div className="text-[11px] text-gray-500">
                                                Diperiksa:{' '}
                                                {formatDateTimeId(
                                                    initialOrder.qc_report
                                                        .inspected_at
                                                )}
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-gray-500">
                                            Menunggu inspeksi tim QC Hub.
                                        </div>
                                    )}
                                </div>
                            </div>

                            {/* POD Photo */}
                            <div className="border border-[#E5E7EB] rounded-lg overflow-hidden bg-[#F9FAFB]">
                                <div className="h-44 bg-gray-100 flex items-center justify-center overflow-hidden">
                                    {initialOrder.delivery_proof
                                        ?.pod_photo_url ? (
                                        <img
                                            src={
                                                initialOrder.delivery_proof
                                                    .pod_photo_url
                                            }
                                            alt="Foto Bukti Serah Terima (POD)"
                                            className="w-full h-full object-cover"
                                        />
                                    ) : (
                                        <div className="text-xs text-gray-400 flex flex-col items-center gap-1">
                                            <Camera className="w-5 h-5" />
                                            <span>Belum ada foto POD</span>
                                        </div>
                                    )}
                                </div>
                                <div className="p-3.5 space-y-1.5 text-xs">
                                    <div className="font-semibold text-gray-900">
                                        2. Foto Serah Terima (POD)
                                    </div>
                                    {initialOrder.delivery_proof ? (
                                        <>
                                            <div className="text-gray-600">
                                                Penerima:{' '}
                                                {
                                                    initialOrder.delivery_proof
                                                        .recipient_name
                                                }
                                            </div>
                                            <div className="flex items-center gap-1 text-[11px] text-gray-500 tabular-nums">
                                                <MapPin className="w-3 h-3 text-[#15803D]" />
                                                {
                                                    initialOrder.delivery_proof
                                                        .latitude
                                                }
                                                ,{' '}
                                                {
                                                    initialOrder.delivery_proof
                                                        .longitude
                                                }
                                            </div>
                                        </>
                                    ) : (
                                        <div className="text-gray-500">
                                            Menunggu pengiriman tiba di outlet.
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>

                    {/* Right: Contract & Escrow Breakdown */}
                    <section className="lg:col-span-5 bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-4">
                        <div className="border-b border-[#F3F4F6] pb-3">
                            <h3 className="text-base font-semibold text-gray-900">
                                Rincian Kontrak &amp; Escrow
                            </h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                                {initialOrder.commodity_name} •{' '}
                                {initialOrder.quantity_kg} kg
                            </p>
                        </div>

                        <div className="space-y-2.5 text-xs">
                            <div className="flex justify-between">
                                <span className="text-gray-500">Petani</span>
                                <span className="font-medium text-gray-900">
                                    {initialOrder.farmer_name}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Hub Gapoktan
                                </span>
                                <span className="font-medium text-gray-900">
                                    {initialOrder.hub_name}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Invoice Xendit
                                </span>
                                <span className="font-mono text-gray-900">
                                    {initialOrder.xendit_invoice_id ?? '-'}
                                </span>
                            </div>

                            <div className="h-px bg-[#E5E7EB] my-2" />

                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Hak Petani
                                </span>
                                <span className="text-gray-900 tabular-nums">
                                    {formatRupiah(
                                        initialOrder.total_farmer_amount
                                    )}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Biaya QC &amp; Logistik Hub (10%)
                                </span>
                                <span className="text-gray-900 tabular-nums">
                                    {formatRupiah(initialOrder.total_hub_fee)}
                                </span>
                            </div>
                            <div className="flex justify-between">
                                <span className="text-gray-500">
                                    Biaya Platform Escrow (5%)
                                </span>
                                <span className="text-gray-900 tabular-nums">
                                    {formatRupiah(
                                        initialOrder.total_platform_fee
                                    )}
                                </span>
                            </div>

                            <div className="pt-3 border-t border-[#E5E7EB] flex justify-between items-baseline">
                                <span className="font-semibold text-gray-900">
                                    Grand Total
                                </span>
                                <span className="text-base font-bold text-[#15803D] tabular-nums">
                                    {formatRupiah(initialOrder.grand_total)}
                                </span>
                            </div>
                        </div>
                    </section>
                </div>
            </div>

            {/* Confirm Delivery Modal */}
            {showConfirmModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-md bg-white border border-[#E5E7EB] rounded-xl p-6">
                        <h3 className="text-base font-semibold text-gray-900">
                            Konfirmasi Barang Sesuai?
                        </h3>
                        <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                            Dengan mengonfirmasi, Anda menyatakan barang telah
                            diterima sesuai kualitas dan kuantitas. Dana escrow{' '}
                            <strong className="text-gray-900 tabular-nums">
                                {formatRupiah(initialOrder.grand_total)}
                            </strong>{' '}
                            akan diteruskan ke Petani dan Gapoktan Hub.
                        </p>

                        <div className="mt-6 flex items-center justify-end gap-2.5">
                            <button
                                type="button"
                                onClick={() => setShowConfirmModal(false)}
                                className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="button"
                                onClick={handleConfirmReceived}
                                className="rounded-md bg-[#15803D] hover:bg-[#166534] px-4 py-2 text-xs font-medium text-white cursor-pointer"
                            >
                                Ya, Konfirmasi Selesai
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Dispute / Complaint Modal */}
            {showDisputeModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
                    <div className="w-full max-w-lg bg-white border border-[#E5E7EB] rounded-xl p-6 max-h-[90vh] overflow-y-auto">
                        <div className="flex items-center justify-between pb-3 border-b border-[#E5E7EB]">
                            <div>
                                <h3 className="text-base font-semibold text-gray-900">
                                    Ajukan Komplain Pesanan
                                </h3>
                                <p className="text-xs text-gray-500 mt-0.5">
                                    Dana escrow akan ditahan selama proses
                                    mediasi Admin.
                                </p>
                            </div>
                            <button
                                type="button"
                                onClick={() => setShowDisputeModal(false)}
                                className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 cursor-pointer"
                            >
                                <X className="w-4 h-4" />
                            </button>
                        </div>

                        <form
                            onSubmit={handleDisputeSubmit}
                            className="mt-4 space-y-4"
                        >
                            <div>
                                <label
                                    htmlFor="reason_category"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Kategori Masalah
                                </label>
                                <select
                                    id="reason_category"
                                    value={disputeForm.data.reason_category}
                                    onChange={(e) =>
                                        disputeForm.setData(
                                            'reason_category',
                                            e.target
                                                .value as DisputeReasonCategory
                                        )
                                    }
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                >
                                    {DISPUTE_REASONS.map((reason) => (
                                        <option
                                            key={reason.value}
                                            value={reason.value}
                                        >
                                            {reason.label}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div>
                                <label
                                    htmlFor="dispute_description"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Kronologi &amp; Detail Kerusakan / Selisih
                                </label>
                                <textarea
                                    id="dispute_description"
                                    rows={3}
                                    required
                                    value={disputeForm.data.description}
                                    onChange={(e) =>
                                        disputeForm.setData(
                                            'description',
                                            e.target.value
                                        )
                                    }
                                    placeholder="Jelaskan ketidaksesuaian yang ditemukan saat barang diterima..."
                                    className="mt-1.5 block w-full p-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                            </div>

                            <ImageUploader
                                label="Foto Bukti Komplain"
                                required
                                value={disputeForm.data.evidence_photo}
                                error={disputeForm.errors.evidence_photo}
                                onChange={(file) => {
                                    disputeForm.clearErrors('evidence_photo');
                                    disputeForm.setData('evidence_photo', file);
                                }}
                            />

                            <div className="pt-2 flex items-center justify-end gap-2.5">
                                <button
                                    type="button"
                                    onClick={() => setShowDisputeModal(false)}
                                    className="rounded-md border border-[#E5E7EB] bg-white px-4 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    Batal
                                </button>
                                <button
                                    type="submit"
                                    className="rounded-md bg-[#B91C1C] hover:bg-red-800 px-4 py-2 text-xs font-medium text-white cursor-pointer"
                                >
                                    Kirim Komplain
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
