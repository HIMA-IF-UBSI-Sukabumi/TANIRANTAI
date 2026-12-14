import { Head, Link, useForm } from '@inertiajs/react';
import { ArrowLeft, CheckCircle2, ShieldCheck } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import ImageUploader from '@/Components/ImageUploader';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

export interface QcTargetOrder {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    farmer_name: string;
    buyer_business_name: string;
    total_farmer_amount: number;
}

interface QcInspectionProps {
    order?: QcTargetOrder;
    pendingOrders?: QcTargetOrder[];
}

const SAMPLE_PENDING_ORDERS: QcTargetOrder[] = [
    {
        id: 'qc-order-1',
        order_code: 'TR-20261203-11C2',
        commodity_name: 'Cabai Keriting Merah',
        quantity_kg: 100,
        farmer_name: 'Budi Santoso',
        buyer_business_name: 'Resto Sunda Rasa',
        total_farmer_amount: 2800000,
    },
    {
        id: 'qc-order-2',
        order_code: 'TR-20261204-55E1',
        commodity_name: 'Buncis Kenya Ekspor',
        quantity_kg: 150,
        farmer_name: 'Slamet Riyadi',
        buyer_business_name: 'Kopi Nusantara',
        total_farmer_amount: 2100000,
    },
];

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

export default function QcInspection({
    order,
    pendingOrders,
}: QcInspectionProps) {
    const orderOptions = pendingOrders ?? (order ? [order] : SAMPLE_PENDING_ORDERS);
    const [selectedOrderId, setSelectedOrderId] = useState<string>(
        order?.id ?? orderOptions[0]?.id ?? ''
    );

    const activeOrder =
        orderOptions.find((item) => item.id === selectedOrderId) ??
        orderOptions[0];

    const { data, setData, post, processing, errors, setError, clearErrors } =
        useForm({
            gross_weight_kg: activeOrder ? activeOrder.quantity_kg + 8.5 : 108.5,
            grade_a_weight_kg: activeOrder ? activeOrder.quantity_kg : 100,
            grade_b_weight_kg: 6.5,
            reject_weight_kg: 2.0,
            qc_photo: null as File | null,
            inspection_notes: '',
        });

    const totalSortedKg = useMemo(() => {
        return (
            Number(data.grade_a_weight_kg || 0) +
            Number(data.grade_b_weight_kg || 0) +
            Number(data.reject_weight_kg || 0)
        );
    }, [data.grade_a_weight_kg, data.grade_b_weight_kg, data.reject_weight_kg]);

    const weightDiff = useMemo(() => {
        return Number(data.gross_weight_kg || 0) - totalSortedKg;
    }, [data.gross_weight_kg, totalSortedKg]);

    const isBalanced = Math.abs(weightDiff) < 0.05;
    const meetsContractTarget = activeOrder
        ? Number(data.grade_a_weight_kg || 0) >= activeOrder.quantity_kg
        : false;

    const submit = (e: FormEvent) => {
        e.preventDefault();
        if (!activeOrder) {
            return;
        }

        if (!meetsContractTarget) {
            setError(
                'grade_a_weight_kg',
                `Berat Grade A minimal harus sama dengan target kontrak (${activeOrder.quantity_kg} kg).`
            );
            return;
        }

        if (!data.qc_photo) {
            setError('qc_photo', 'Foto bukti timbangan digital wajib diunggah.');
            return;
        }

        post(`/gapoktan/orders/${activeOrder.id}/qc`, {
            forceFormData: true,
        });
    };

    return (
        <AuthenticatedLayout title="Inspeksi Quality Control (QC)">
            <Head title="Inspeksi QC Hub" />

            <div className="max-w-[820px] mx-auto space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <Link
                        href="/gapoktan/stock-incoming"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Stok Masuk
                    </Link>

                    {orderOptions.length > 1 && (
                        <select
                            value={selectedOrderId}
                            onChange={(e) => setSelectedOrderId(e.target.value)}
                            className="h-9 px-3 text-xs bg-white border border-[#E5E7EB] rounded-md focus:border-[#15803D] focus:outline-none font-mono"
                        >
                            {orderOptions.map((item) => (
                                <option key={item.id} value={item.id}>
                                    {item.order_code} — {item.commodity_name}
                                </option>
                            ))}
                        </select>
                    )}
                </div>

                {activeOrder && (
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                        <div>
                            <div className="flex items-center gap-2">
                                <span className="font-mono text-xs font-semibold text-[#15803D] bg-[#F0FDF4] border border-[#DCFCE7] px-2 py-0.5 rounded">
                                    {activeOrder.order_code}
                                </span>
                                <span className="text-xs text-gray-500">
                                    Petani: {activeOrder.farmer_name}
                                </span>
                            </div>
                            <h2 className="mt-2 text-base font-semibold text-gray-900">
                                {activeOrder.commodity_name} • Target Kontrak{' '}
                                <span className="tabular-nums">
                                    {activeOrder.quantity_kg} kg
                                </span>
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Pembeli: {activeOrder.buyer_business_name}
                            </p>
                        </div>

                        <div className="text-left sm:text-right">
                            <span className="text-[11px] text-gray-500 uppercase tracking-wider">
                                Hak Petani di Escrow
                            </span>
                            <div className="text-base font-bold text-gray-900 tabular-nums">
                                {formatRupiah(activeOrder.total_farmer_amount)}
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-white border border-[#E5E7EB] rounded-lg p-6">
                    <form onSubmit={submit} className="space-y-6">
                        <div>
                            <h3 className="text-sm font-semibold text-gray-900">
                                1. Pencatatan Berat Timbangan &amp; Grading Mutu
                            </h3>
                            <p className="text-xs text-gray-500 mt-0.5">
                                Input berat kotor saat bongkar muat dan hasil
                                pemilahan Grade A, Grade B, serta Reject.
                            </p>

                            <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                                {/* Gross Weight */}
                                <div className="p-3.5 rounded-lg border border-[#E5E7EB] bg-[#F9FAFB]">
                                    <label
                                        htmlFor="gross_weight_kg"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Berat Kotor Diterima (Gross)
                                    </label>
                                    <div className="mt-2 relative">
                                        <input
                                            id="gross_weight_kg"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={data.gross_weight_kg}
                                            onChange={(e) =>
                                                setData(
                                                    'gross_weight_kg',
                                                    Number(e.target.value)
                                                )
                                            }
                                            required
                                            className="w-full h-10 pl-3 pr-10 text-base font-semibold text-right bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                            kg
                                        </span>
                                    </div>
                                    {errors.gross_weight_kg && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.gross_weight_kg}
                                        </p>
                                    )}
                                </div>

                                {/* Grade A Weight */}
                                <div className="p-3.5 rounded-lg border border-[#15803D]/40 bg-[#F0FDF4]/60">
                                    <div className="flex items-center justify-between">
                                        <label
                                            htmlFor="grade_a_weight_kg"
                                            className="block text-xs font-semibold text-[#15803D]"
                                        >
                                            Lolos Grade A (Alokasi B2B)
                                        </label>
                                        {activeOrder && (
                                            <span className="text-[11px] font-medium text-[#15803D] tabular-nums">
                                                Min. {activeOrder.quantity_kg} kg
                                            </span>
                                        )}
                                    </div>
                                    <div className="mt-2 relative">
                                        <input
                                            id="grade_a_weight_kg"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={data.grade_a_weight_kg}
                                            onChange={(e) => {
                                                clearErrors('grade_a_weight_kg');
                                                setData(
                                                    'grade_a_weight_kg',
                                                    Number(e.target.value)
                                                );
                                            }}
                                            required
                                            className="w-full h-10 pl-3 pr-10 text-base font-semibold text-right text-[#15803D] bg-white border border-[#15803D]/50 rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-medium text-[#15803D]">
                                            kg
                                        </span>
                                    </div>
                                    {errors.grade_a_weight_kg && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.grade_a_weight_kg}
                                        </p>
                                    )}
                                </div>

                                {/* Grade B Weight */}
                                <div className="p-3.5 rounded-lg border border-[#E5E7EB] bg-white">
                                    <label
                                        htmlFor="grade_b_weight_kg"
                                        className="block text-xs font-medium text-gray-700"
                                    >
                                        Grade B (Pasar Lokal)
                                    </label>
                                    <div className="mt-2 relative">
                                        <input
                                            id="grade_b_weight_kg"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={data.grade_b_weight_kg}
                                            onChange={(e) =>
                                                setData(
                                                    'grade_b_weight_kg',
                                                    Number(e.target.value)
                                                )
                                            }
                                            className="w-full h-10 pl-3 pr-10 text-base font-semibold text-right bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                            kg
                                        </span>
                                    </div>
                                </div>

                                {/* Reject Weight */}
                                <div className="p-3.5 rounded-lg border border-[#E5E7EB] bg-white">
                                    <label
                                        htmlFor="reject_weight_kg"
                                        className="block text-xs font-medium text-[#B91C1C]"
                                    >
                                        Reject / Rusak (Afkir)
                                    </label>
                                    <div className="mt-2 relative">
                                        <input
                                            id="reject_weight_kg"
                                            type="number"
                                            step="0.01"
                                            min="0"
                                            value={data.reject_weight_kg}
                                            onChange={(e) =>
                                                setData(
                                                    'reject_weight_kg',
                                                    Number(e.target.value)
                                                )
                                            }
                                            className="w-full h-10 pl-3 pr-10 text-base font-semibold text-right text-[#B91C1C] bg-white border border-[#D1D5DB] rounded-md focus:border-[#B91C1C] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                            kg
                                        </span>
                                    </div>
                                </div>
                            </div>

                            {/* Balance Strip */}
                            <div className="mt-3 p-3 rounded-lg bg-[#F9FAFB] border border-[#E5E7EB] flex flex-wrap items-center justify-between gap-2 text-xs">
                                <span className="text-gray-600 tabular-nums">
                                    Total Sortir: {data.grade_a_weight_kg} +{' '}
                                    {data.grade_b_weight_kg} +{' '}
                                    {data.reject_weight_kg} ={' '}
                                    <strong className="text-gray-900">
                                        {totalSortedKg.toFixed(2)} kg
                                    </strong>
                                </span>
                                <span
                                    className={`inline-flex items-center gap-1.5 font-semibold tabular-nums ${
                                        isBalanced
                                            ? 'text-[#15803D]'
                                            : 'text-amber-700'
                                    }`}
                                >
                                    <span
                                        className={`w-2 h-2 rounded-full ${
                                            isBalanced
                                                ? 'bg-[#15803D]'
                                                : 'bg-amber-500'
                                        }`}
                                    />
                                    {isBalanced
                                        ? 'Neraca Timbang SEIMBANG'
                                        : `Selisih ${weightDiff.toFixed(2)} kg dari berat kotor`}
                                </span>
                            </div>
                        </div>

                        {/* Section 2: Digital Scale Photo */}
                        <ImageUploader
                            label="2. Foto Bukti Timbangan Digital"
                            helperText="Unggah foto hasil timbangan digital di Hub Gapoktan (JPG, PNG, WEBP, maks. 5 MB)."
                            required
                            value={data.qc_photo}
                            error={errors.qc_photo}
                            onChange={(file) => {
                                clearErrors('qc_photo');
                                setData('qc_photo', file);
                            }}
                        />

                        {/* Section 3: Inspection Notes */}
                        <div>
                            <label
                                htmlFor="inspection_notes"
                                className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                            >
                                3. Catatan Inspeksi Mutu
                            </label>
                            <textarea
                                id="inspection_notes"
                                rows={3}
                                value={data.inspection_notes}
                                onChange={(e) =>
                                    setData('inspection_notes', e.target.value)
                                }
                                placeholder="Tambahkan catatan tingkat kematangan, keseragaman ukuran, dan kondisi kemasan..."
                                className="mt-1.5 block w-full p-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                            />
                            {errors.inspection_notes && (
                                <p className="mt-1 text-xs text-red-600">
                                    {errors.inspection_notes}
                                </p>
                            )}
                        </div>

                        <div className="pt-4 border-t border-[#E5E7EB] flex flex-col-reverse sm:flex-row items-center justify-between gap-3">
                            <Link
                                href="/gapoktan/stock-incoming"
                                className="w-full sm:w-auto text-center rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing || !activeOrder}
                                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-xs font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                <CheckCircle2 className="w-4 h-4" />
                                {processing
                                    ? 'Menyimpan...'
                                    : 'Simpan Laporan & Ubah ke QC_VERIFIED'}
                            </button>
                        </div>

                        <div className="rounded-lg p-3.5 bg-[#F0FDF4] border border-[#DCFCE7] flex items-start gap-2.5 text-xs text-[#15803D]">
                            <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                            <span>
                                Setelah berstatus <strong>QC_VERIFIED</strong>,
                                pesanan siap dijadwalkan pengirimannya ke outlet
                                pembeli oleh armada internal Gapoktan Hub.
                            </span>
                        </div>
                    </form>
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
