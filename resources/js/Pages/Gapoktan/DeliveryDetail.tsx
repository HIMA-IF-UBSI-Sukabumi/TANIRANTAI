import { Head, Link, router, useForm } from '@inertiajs/react';
import {
    ArrowLeft,
    Check,
    Crosshair,
    MapPin,
    Truck,
} from 'lucide-react';
import { FormEvent, useCallback, useEffect, useState } from 'react';
import ImageUploader from '@/Components/ImageUploader';
import StatusBadge from '@/Components/StatusBadge';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';
import { PreOrderStatus } from '@/types';

export interface DeliveryOrderDetail {
    id: string;
    order_code: string;
    commodity_name: string;
    quantity_kg: number;
    buyer_business_name: string;
    outlet_address: string;
    pic_name: string;
    status: PreOrderStatus;
    delivery_proof: {
        courier_name: string;
        recipient_name: string;
        pod_photo_url: string;
        latitude: string;
        longitude: string;
        received_at: string;
    } | null;
}

interface DeliveryDetailProps {
    orderId: string;
    order: DeliveryOrderDetail;
}

export default function DeliveryDetail({
    order,
}: DeliveryDetailProps) {
    const activeOrder = order;

    const [locating, setLocating] = useState(false);
    const [gpsStatus, setGpsStatus] = useState<string>(
        'Mendeteksi koordinat GPS...'
    );
    const [markingTransit, setMarkingTransit] = useState(false);

    const { data, setData, post, processing, errors, setError, clearErrors } =
        useForm({
            courier_name: '',
            recipient_name: activeOrder.pic_name,
            latitude: '',
            longitude: '',
            pod_photo: null as File | null,
        });

    const captureGps = useCallback(() => {
        if (!navigator.geolocation) {
            setGpsStatus('Geolokasi tidak didukung browser; gunakan input manual.');
            return;
        }

        setLocating(true);
        setGpsStatus('Mengambil koordinat GPS browser...');

        navigator.geolocation.getCurrentPosition(
            (position) => {
                setData((prev) => ({
                    ...prev,
                    latitude: position.coords.latitude.toFixed(8),
                    longitude: position.coords.longitude.toFixed(8),
                }));
                setLocating(false);
                setGpsStatus('Koordinat GPS terkunci otomatis.');
            },
            () => {
                setLocating(false);
                setGpsStatus(
                    'Izin lokasi ditolak / tidak tersedia; isi koordinat secara manual.'
                );
            },
            { enableHighAccuracy: true, timeout: 10000 }
        );
    }, [setData]);

    useEffect(() => {
        captureGps();
    }, [captureGps]);

    const handleMarkInTransit = () => {
        setMarkingTransit(true);
        router.post(
            `/gapoktan/orders/${activeOrder.id}/in-transit`,
            {},
            {
                preserveScroll: true,
                onFinish: () => setMarkingTransit(false),
            }
        );
    };

    const submitPod = (e: FormEvent) => {
        e.preventDefault();
        if (!data.pod_photo) {
            setError(
                'pod_photo',
                'Foto bukti serah terima (POD) wajib diunggah.'
            );
            return;
        }

        post(`/gapoktan/orders/${activeOrder.id}/deliver`, {
            forceFormData: true,
        });
    };

    const isDelivered =
        activeOrder.status === 'DELIVERED' ||
        activeOrder.status === 'COMPLETED';
    const isInTransit = activeOrder.status === 'IN_TRANSIT';

    return (
        <AuthenticatedLayout
            title={`Pengiriman & POD ${activeOrder.order_code}`}
        >
            <Head title={`POD ${activeOrder.order_code}`} />

            <div className="max-w-[860px] mx-auto space-y-6">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <Link
                        href="/gapoktan/deliveries"
                        className="inline-flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
                    >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        Kembali ke Manajemen Pengiriman
                    </Link>

                    <div className="flex items-center gap-2.5">
                        <StatusBadge
                            status={activeOrder.status}
                            variant="order"
                            size="md"
                        />
                        {activeOrder.status === 'QC_VERIFIED' && (
                            <button
                                type="button"
                                disabled={markingTransit}
                                onClick={handleMarkInTransit}
                                className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D] bg-white hover:bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] cursor-pointer"
                            >
                                <Truck className="w-3.5 h-3.5" />
                                {markingTransit
                                    ? 'Memproses...'
                                    : 'Tandai IN_TRANSIT'}
                            </button>
                        )}
                    </div>
                </div>

                {/* Order & Logistics Stepper Card */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-6 space-y-5">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-[#E5E7EB]">
                        <div>
                            <h2 className="text-base font-semibold text-gray-900">
                                {activeOrder.buyer_business_name} —{' '}
                                <span className="font-mono text-sm">
                                    {activeOrder.order_code}
                                </span>
                            </h2>
                            <p className="text-xs text-gray-500 mt-0.5">
                                {activeOrder.commodity_name} (
                                {activeOrder.quantity_kg} kg Grade A) • Tujuan:{' '}
                                {activeOrder.outlet_address}
                            </p>
                        </div>
                    </div>

                    {/* 3-Step Mini Stepper */}
                    <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 flex items-center justify-between gap-2 text-xs">
                        <div className="flex items-center gap-2">
                            <span className="w-6 h-6 rounded-full bg-[#15803D] text-white flex items-center justify-center">
                                <Check className="w-3.5 h-3.5" />
                            </span>
                            <span className="font-semibold text-gray-900">
                                QC_VERIFIED
                            </span>
                        </div>
                        <div className="flex-1 h-0.5 bg-[#15803D]" />
                        <div className="flex items-center gap-2">
                            <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center ${
                                    isInTransit || isDelivered
                                        ? 'bg-[#15803D] text-white'
                                        : 'bg-white border border-[#D1D5DB] text-gray-400'
                                }`}
                            >
                                {isDelivered ? (
                                    <Check className="w-3.5 h-3.5" />
                                ) : (
                                    <Truck className="w-3 h-3" />
                                )}
                            </span>
                            <span
                                className={
                                    isInTransit || isDelivered
                                        ? 'font-semibold text-[#15803D]'
                                        : 'text-gray-500'
                                }
                            >
                                IN_TRANSIT
                            </span>
                        </div>
                        <div
                            className={`flex-1 h-0.5 ${
                                isDelivered ? 'bg-[#15803D]' : 'bg-[#E5E7EB]'
                            }`}
                        />
                        <div className="flex items-center gap-2">
                            <span
                                className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-semibold ${
                                    isDelivered
                                        ? 'bg-[#15803D] text-white'
                                        : 'bg-white border border-[#D1D5DB] text-gray-400'
                                }`}
                            >
                                {isDelivered ? (
                                    <Check className="w-3.5 h-3.5" />
                                ) : (
                                    '3'
                                )}
                            </span>
                            <span
                                className={
                                    isDelivered
                                        ? 'font-semibold text-[#15803D]'
                                        : 'text-gray-500'
                                }
                            >
                                DELIVERED
                            </span>
                        </div>
                    </div>

                    {isDelivered && activeOrder.delivery_proof ? (
                        <section className="space-y-5 rounded-lg border border-[#E5E7EB] bg-white p-5">
                            <div>
                                <h3 className="text-sm font-semibold text-gray-900">
                                    Bukti Serah Terima (POD)
                                </h3>
                                <p className="mt-1 text-xs text-gray-500">
                                    Bukti pengiriman yang sudah tercatat untuk pesanan ini.
                                </p>
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <div>
                                    <p className="text-xs text-gray-500">Kurir / Armada</p>
                                    <p className="mt-1 text-sm font-medium text-gray-900">
                                        {activeOrder.delivery_proof.courier_name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Nama Penerima</p>
                                    <p className="mt-1 text-sm font-medium text-gray-900">
                                        {activeOrder.delivery_proof.recipient_name}
                                    </p>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Koordinat Serah Terima</p>
                                    <a
                                        href={`https://www.google.com/maps?q=${activeOrder.delivery_proof.latitude},${activeOrder.delivery_proof.longitude}`}
                                        target="_blank"
                                        rel="noreferrer"
                                        className="mt-1 inline-block text-sm text-[#15803D] hover:underline"
                                    >
                                        {activeOrder.delivery_proof.latitude},{' '}
                                        {activeOrder.delivery_proof.longitude}
                                    </a>
                                </div>
                                <div>
                                    <p className="text-xs text-gray-500">Waktu Diterima</p>
                                    <p className="mt-1 text-sm text-gray-900">
                                        {new Intl.DateTimeFormat('id-ID', {
                                            dateStyle: 'medium',
                                            timeStyle: 'short',
                                        }).format(
                                            new Date(activeOrder.delivery_proof.received_at)
                                        )}
                                    </p>
                                </div>
                            </div>

                            <img
                                src={activeOrder.delivery_proof.pod_photo_url}
                                alt={`Foto bukti serah terima pesanan ${activeOrder.order_code}`}
                                className="max-h-[480px] w-full rounded-lg border border-[#E5E7EB] bg-[#F9FAFB] object-contain"
                            />
                        </section>
                    ) : isDelivered ? (
                        <p className="rounded-md border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
                            Bukti serah terima belum tersedia untuk pesanan ini.
                        </p>
                    ) : (
                    <form onSubmit={submitPod} className="space-y-5">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div>
                                <label
                                    htmlFor="courier_name"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Kurir / Armada Internal Hub
                                </label>
                                <input
                                    id="courier_name"
                                    type="text"
                                    value={data.courier_name}
                                    onChange={(e) =>
                                        setData('courier_name', e.target.value)
                                    }
                                    required
                                    placeholder="Nama kurir & plat kendaraan"
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.courier_name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.courier_name}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label
                                    htmlFor="recipient_name"
                                    className="block text-xs font-medium text-gray-700"
                                >
                                    Nama Penerima di Outlet Buyer
                                </label>
                                <input
                                    id="recipient_name"
                                    type="text"
                                    value={data.recipient_name}
                                    onChange={(e) =>
                                        setData(
                                            'recipient_name',
                                            e.target.value
                                        )
                                    }
                                    required
                                    placeholder="Nama PIC penerima"
                                    className="mt-1.5 block w-full h-10 px-3 text-sm bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none"
                                />
                                {errors.recipient_name && (
                                    <p className="mt-1 text-xs text-red-600">
                                        {errors.recipient_name}
                                    </p>
                                )}
                            </div>
                        </div>

                        {/* Auto-Captured Browser GPS Coordinates */}
                        <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 space-y-3">
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                                <div className="flex items-center gap-2 text-xs">
                                    <MapPin className="w-4 h-4 text-[#15803D]" />
                                    <span className="font-semibold text-gray-900">
                                        Koordinat GPS Serah Terima
                                    </span>
                                    <span className="text-gray-500">
                                        ({gpsStatus})
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    disabled={locating}
                                    onClick={captureGps}
                                    className="inline-flex items-center gap-1.5 rounded-md border border-[#15803D] bg-white hover:bg-[#F0FDF4] px-3 py-1.5 text-xs font-medium text-[#15803D] disabled:opacity-50 cursor-pointer shrink-0"
                                >
                                    <Crosshair className="w-3.5 h-3.5" />
                                    {locating
                                        ? 'Mengambil...'
                                        : 'Ambil Ulang GPS'}
                                </button>
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                <div>
                                    <label
                                        htmlFor="pod_latitude"
                                        className="block text-[11px] font-medium text-gray-600"
                                    >
                                        Latitude
                                    </label>
                                    <input
                                        id="pod_latitude"
                                        type="text"
                                        value={data.latitude}
                                        onChange={(e) =>
                                            setData('latitude', e.target.value)
                                        }
                                        required
                                        className="mt-1 block w-full h-9 px-3 font-mono text-xs bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.latitude && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.latitude}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label
                                        htmlFor="pod_longitude"
                                        className="block text-[11px] font-medium text-gray-600"
                                    >
                                        Longitude
                                    </label>
                                    <input
                                        id="pod_longitude"
                                        type="text"
                                        value={data.longitude}
                                        onChange={(e) =>
                                            setData('longitude', e.target.value)
                                        }
                                        required
                                        className="mt-1 block w-full h-9 px-3 font-mono text-xs bg-white border border-[#D1D5DB] rounded-md focus:border-[#15803D] focus:outline-none tabular-nums"
                                    />
                                    {errors.longitude && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {errors.longitude}
                                        </p>
                                    )}
                                </div>
                            </div>
                        </div>

                        <ImageUploader
                            label="Foto Bukti Serah Terima (POD)"
                            helperText="Unggah foto barang bersama penerima di lokasi outlet buyer (JPG, PNG, WEBP, maks. 5 MB)."
                            required
                            value={data.pod_photo}
                            error={errors.pod_photo}
                            onChange={(file) => {
                                clearErrors('pod_photo');
                                setData('pod_photo', file);
                            }}
                        />

                        <div className="pt-3 border-t border-[#E5E7EB] flex justify-end gap-3">
                            <Link
                                href="/gapoktan/deliveries"
                                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50"
                            >
                                Batal
                            </Link>
                            <button
                                type="submit"
                                disabled={processing || isDelivered}
                                className="rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-xs font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                {processing
                                    ? 'Mengirim POD...'
                                    : isDelivered
                                      ? 'Sudah DELIVERED'
                                      : 'Simpan POD & Ubah ke DELIVERED'}
                            </button>
                        </div>
                    </form>
                    )}
                </div>
            </div>
        </AuthenticatedLayout>
    );
}
