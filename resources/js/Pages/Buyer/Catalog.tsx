import { Head, Link, router, useForm } from '@inertiajs/react';
import { Calendar, MapPin, Search, ShoppingBag, User, X } from 'lucide-react';
import { FormEvent, useMemo, useState } from 'react';
import PriceCalculator from '@/Components/PriceCalculator';
import AuthenticatedLayout from '@/Layouts/AuthenticatedLayout';

interface CatalogListingItem {
    id: string;
    commodity_name: string;
    estimated_harvest_date: string;
    total_quantity_kg: string | number;
    remaining_stock_kg: string | number;
    farmer_price_per_kg: string | number;
    hub_fee_per_kg: string | number;
    platform_fee_per_kg: string | number;
    b2b_price_per_kg: string | number;
    status: string;
    farmer_profile?: {
        id: string;
        user?: {
            name: string;
        } | null;
    } | null;
    gapoktan_hub?: {
        id: string;
        hub_name: string;
        address_text: string;
        is_verified: boolean;
    } | null;
}

interface PaginationLink {
    url: string | null;
    label: string;
    active: boolean;
}

interface CatalogProps {
    listings: {
        data: CatalogListingItem[];
        links: PaginationLink[];
        current_page: number;
        last_page: number;
        total: number;
    };
    filters: {
        commodity?: string;
        q?: string;
    };
}

const COMMODITY_PILLS = [
    { label: 'Semua', value: '' },
    { label: 'Tomat', value: 'Tomat' },
    { label: 'Cabai', value: 'Cabai' },
    { label: 'Buncis', value: 'Buncis' },
];

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

function formatDateId(dateString: string): string {
    return new Intl.DateTimeFormat('id-ID', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
    }).format(new Date(dateString));
}

export default function Catalog({ listings, filters }: CatalogProps) {
    const [search, setSearch] = useState(filters.q ?? '');
    const [selectedCommodity, setSelectedCommodity] = useState(
        filters.commodity ?? ''
    );
    const [selectedRegion, setSelectedRegion] = useState('all');
    const [checkoutListing, setCheckoutListing] =
        useState<CatalogListingItem | null>(null);

    const checkoutForm = useForm({
        harvest_listing_id: '',
        quantity_kg: 50,
    });

    const regions = useMemo(() => {
        const set = new Set<string>();
        listings.data.forEach((item) => {
            const addr = item.gapoktan_hub?.address_text;
            if (addr) {
                const parts = addr.split(',');
                const regionLabel = parts[parts.length - 1]?.trim();
                if (regionLabel) {
                    set.add(regionLabel);
                }
            }
        });
        return Array.from(set);
    }, [listings.data]);

    const visibleListings = useMemo(() => {
        if (selectedRegion === 'all') {
            return listings.data;
        }
        return listings.data.filter((item) =>
            (item.gapoktan_hub?.address_text ?? '')
                .toLowerCase()
                .includes(selectedRegion.toLowerCase())
        );
    }, [listings.data, selectedRegion]);

    const totalRemainingKg = useMemo(() => {
        return visibleListings.reduce(
            (sum, item) => sum + Number(item.remaining_stock_kg || 0),
            0
        );
    }, [visibleListings]);

    const applyServerFilter = (nextQ: string, nextCommodity: string) => {
        router.get(
            '/buyer/catalog',
            {
                q: nextQ.trim() || undefined,
                commodity: nextCommodity || undefined,
            },
            {
                preserveState: true,
                replace: true,
            }
        );
    };

    const handleSearchSubmit = (e: FormEvent) => {
        e.preventDefault();
        applyServerFilter(search, selectedCommodity);
    };

    const handleCommodityClick = (value: string) => {
        setSelectedCommodity(value);
        applyServerFilter(search, value);
    };

    const openCheckout = (listing: CatalogListingItem) => {
        const remaining = Number(listing.remaining_stock_kg || 0);
        const defaultQty = Math.min(50, Math.max(1, Math.floor(remaining)));
        setCheckoutListing(listing);
        checkoutForm.setData({
            harvest_listing_id: listing.id,
            quantity_kg: defaultQty,
        });
        checkoutForm.clearErrors();
    };

    const submitCheckout = (e: FormEvent) => {
        e.preventDefault();
        const paymentWindow = window.open('about:blank', '_blank');

        checkoutForm.post('/buyer/pre-orders', {
            onSuccess: (page) => {
                const flash = page.props.flash as { payment_url?: string };
                const paymentUrl = flash.payment_url;

                if (!paymentUrl) {
                    paymentWindow?.close();
                    return;
                }

                if (paymentWindow) {
                    paymentWindow.opener = null;
                    paymentWindow.location.href = paymentUrl;
                    return;
                }

                window.location.assign(paymentUrl);
            },
            onError: () => paymentWindow?.close(),
        });
    };

    return (
        <AuthenticatedLayout title="Kalender Estimasi Panen">
            <Head title="Katalog Panen B2B" />

            <div className="max-w-[1080px] mx-auto space-y-6">
                {/* Summary Metrics Strip */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-4">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Batch Panen Tersedia
                        </span>
                        <div className="mt-1.5 text-xl font-bold text-gray-900 tabular-nums">
                            {listings.total} Batch Aktif
                        </div>
                    </div>
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-4">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Total Sisa Kuota (Halaman Ini)
                        </span>
                        <div className="mt-1.5 text-xl font-bold text-[#15803D] tabular-nums">
                            {new Intl.NumberFormat('id-ID').format(
                                totalRemainingKg
                            )}{' '}
                            kg
                        </div>
                    </div>
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-4">
                        <span className="text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                            Standar Mutu &amp; Pembayaran
                        </span>
                        <div className="mt-1.5 text-sm font-semibold text-gray-900">
                            Sortir QC Hub + Escrow Xendit
                        </div>
                    </div>
                </div>

                {/* Filter Bar */}
                <div className="bg-white border border-[#E5E7EB] rounded-lg p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                    <div className="flex flex-wrap items-center gap-3">
                        <form
                            onSubmit={handleSearchSubmit}
                            className="relative w-full sm:w-64"
                        >
                            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
                            <input
                                type="text"
                                value={search}
                                onChange={(e) => setSearch(e.target.value)}
                                placeholder="Cari komoditas, petani, hub..."
                                className="w-full h-9 pl-9 pr-3 text-xs bg-[#F9FAFB] border border-[#E5E7EB] rounded-md focus:bg-white focus:border-[#15803D] focus:outline-none"
                            />
                        </form>

                        <div className="flex flex-wrap items-center gap-1.5">
                            {COMMODITY_PILLS.map((pill) => {
                                const active =
                                    selectedCommodity === pill.value;
                                return (
                                    <button
                                        key={pill.label}
                                        type="button"
                                        onClick={() =>
                                            handleCommodityClick(pill.value)
                                        }
                                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                                            active
                                                ? 'bg-[#F0FDF4] text-[#15803D] border-[#15803D]'
                                                : 'bg-white text-gray-600 border-[#E5E7EB] hover:text-gray-900'
                                        }`}
                                    >
                                        {pill.label}
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="flex items-center gap-2">
                        <label
                            htmlFor="region-filter"
                            className="text-xs text-gray-500 shrink-0"
                        >
                            Wilayah:
                        </label>
                        <select
                            id="region-filter"
                            value={selectedRegion}
                            onChange={(e) => setSelectedRegion(e.target.value)}
                            className="h-9 px-3 text-xs bg-white border border-[#E5E7EB] rounded-md focus:border-[#15803D] focus:outline-none"
                        >
                            <option value="all">Semua Wilayah</option>
                            {regions.map((region) => (
                                <option key={region} value={region}>
                                    {region}
                                </option>
                            ))}
                        </select>
                    </div>
                </div>

                {/* Harvest Cards Grid */}
                {visibleListings.length === 0 ? (
                    <div className="bg-white border border-[#E5E7EB] rounded-lg p-10 text-center text-sm text-gray-500">
                        Belum ada jadwal panen aktif yang sesuai filter
                        pencarian Anda.
                    </div>
                ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {visibleListings.map((item) => {
                            const totalKg = Number(item.total_quantity_kg || 0);
                            const remainingKg = Number(
                                item.remaining_stock_kg || 0
                            );
                            const remainingPercent =
                                totalKg > 0
                                    ? Math.min(
                                          100,
                                          Math.round(
                                              (remainingKg / totalKg) * 100
                                          )
                                      )
                                    : 0;

                            return (
                                <div
                                    key={item.id}
                                    className="bg-white border border-[#E5E7EB] hover:border-[#15803D] transition-colors rounded-lg p-5 flex flex-col justify-between"
                                >
                                    <div>
                                        <div className="flex items-center justify-between gap-2">
                                            <span className="inline-flex items-center gap-1 rounded-full bg-[#F9FAFB] border border-[#E5E7EB] px-2.5 py-0.5 text-[11px] font-medium text-gray-700 tabular-nums">
                                                <Calendar className="w-3 h-3 text-[#15803D]" />
                                                Panen:{' '}
                                                {formatDateId(
                                                    item.estimated_harvest_date
                                                )}
                                            </span>
                                            {item.gapoktan_hub?.is_verified && (
                                                <span className="inline-flex items-center rounded-full bg-[#ECFDF5] border border-[#A7F3D0] px-2 py-0.5 text-[11px] font-medium text-[#15803D]">
                                                    Hub Verified
                                                </span>
                                            )}
                                        </div>

                                        <h3 className="mt-3 text-base font-semibold text-gray-900">
                                            {item.commodity_name}
                                        </h3>

                                        <div className="mt-2 space-y-1 text-xs text-gray-500">
                                            <div className="flex items-center gap-1.5">
                                                <User className="w-3.5 h-3.5 shrink-0" />
                                                <span>
                                                    Petani:{' '}
                                                    <strong className="font-medium text-gray-800">
                                                        {item.farmer_profile
                                                            ?.user?.name ??
                                                            'Mitra Petani'}
                                                    </strong>
                                                </span>
                                            </div>
                                            <div className="flex items-center gap-1.5">
                                                <MapPin className="w-3.5 h-3.5 shrink-0" />
                                                <span className="truncate">
                                                    {item.gapoktan_hub
                                                        ?.hub_name ??
                                                        'Gapoktan Hub'}
                                                </span>
                                            </div>
                                        </div>

                                        {/* Remaining Stock Progress Bar */}
                                        <div className="mt-4 pt-3 border-t border-[#F3F4F6]">
                                            <div className="flex items-center justify-between text-xs mb-1.5">
                                                <span className="text-gray-500">
                                                    Sisa Kuota
                                                </span>
                                                <span className="font-semibold text-gray-900 tabular-nums">
                                                    {remainingKg} / {totalKg} kg
                                                </span>
                                            </div>
                                            <div className="h-1.5 w-full bg-[#E5E7EB] rounded-full overflow-hidden">
                                                <div
                                                    className="h-full bg-[#15803D]"
                                                    style={{
                                                        width: `${remainingPercent}%`,
                                                    }}
                                                />
                                            </div>
                                        </div>
                                    </div>

                                    <div className="mt-5 pt-4 border-t border-[#E5E7EB] flex items-center justify-between gap-3">
                                        <div>
                                            <div className="text-[11px] text-gray-500">
                                                Harga B2B
                                            </div>
                                            <div className="text-base font-bold text-[#15803D] tabular-nums">
                                                {formatRupiah(
                                                    Number(
                                                        item.b2b_price_per_kg
                                                    )
                                                )}
                                                <span className="text-xs font-normal text-gray-500">
                                                    {' '}
                                                    / kg
                                                </span>
                                            </div>
                                        </div>

                                        <button
                                            type="button"
                                            onClick={() => openCheckout(item)}
                                            className="inline-flex items-center gap-1.5 rounded-md bg-[#15803D] hover:bg-[#166534] px-3.5 py-2 text-xs font-medium text-white transition-colors cursor-pointer"
                                        >
                                            <ShoppingBag className="w-3.5 h-3.5" />
                                            Pre-Order
                                        </button>
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                )}

                {/* Pagination */}
                {listings.last_page > 1 && (
                    <div className="flex items-center justify-center gap-1.5 pt-2">
                        {listings.links.map((link, idx) =>
                            link.url ? (
                                <Link
                                    key={idx}
                                    href={link.url}
                                    className={`px-3 py-1.5 rounded-md border text-xs font-medium ${
                                        link.active
                                            ? 'bg-[#15803D] text-white border-[#15803D]'
                                            : 'bg-white text-gray-700 border-[#E5E7EB] hover:bg-gray-50'
                                    }`}
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                />
                            ) : (
                                <span
                                    key={idx}
                                    className="px-3 py-1.5 rounded-md border border-[#E5E7EB] bg-[#F9FAFB] text-xs text-gray-400"
                                    dangerouslySetInnerHTML={{
                                        __html: link.label,
                                    }}
                                />
                            )
                        )}
                    </div>
                )}
            </div>

            {/* Checkout Drawer / Modal */}
            {checkoutListing && (
                <div className="fixed inset-0 z-50 flex justify-end bg-black/40">
                    <div className="w-full max-w-lg bg-white h-full border-l border-[#E5E7EB] p-6 flex flex-col justify-between overflow-y-auto">
                        <div>
                            <div className="flex items-center justify-between pb-4 border-b border-[#E5E7EB]">
                                <div>
                                    <h2 className="text-base font-semibold text-gray-900">
                                        Checkout Pre-Order B2B
                                    </h2>
                                    <p className="text-xs text-gray-500 mt-0.5">
                                        {checkoutListing.commodity_name} •{' '}
                                        {checkoutListing.gapoktan_hub
                                            ?.hub_name ?? 'Gapoktan Hub'}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={() => setCheckoutListing(null)}
                                    className="p-1.5 rounded-md text-gray-400 hover:text-gray-700 hover:bg-gray-50 cursor-pointer"
                                >
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <form
                                id="checkout-form"
                                onSubmit={submitCheckout}
                                className="mt-5 space-y-5"
                            >
                                <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 space-y-2 text-xs">
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">
                                            Petani Produsen
                                        </span>
                                        <span className="font-medium text-gray-900">
                                            {checkoutListing.farmer_profile
                                                ?.user?.name ?? '-'}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">
                                            Estimasi Panen
                                        </span>
                                        <span className="font-medium text-gray-900 tabular-nums">
                                            {formatDateId(
                                                checkoutListing.estimated_harvest_date
                                            )}
                                        </span>
                                    </div>
                                    <div className="flex justify-between">
                                        <span className="text-gray-500">
                                            Sisa Kuota Tersedia
                                        </span>
                                        <span className="font-semibold text-[#15803D] tabular-nums">
                                            {checkoutListing.remaining_stock_kg}{' '}
                                            kg
                                        </span>
                                    </div>
                                </div>

                                <div>
                                    <label
                                        htmlFor="checkout_quantity_kg"
                                        className="block text-xs font-semibold uppercase tracking-wider text-gray-700"
                                    >
                                        Kuantitas Pesanan (kg)
                                    </label>
                                    <div className="mt-1.5 relative">
                                        <input
                                            id="checkout_quantity_kg"
                                            type="number"
                                            min={1}
                                            max={Number(
                                                checkoutListing.remaining_stock_kg
                                            )}
                                            step="0.5"
                                            value={
                                                checkoutForm.data.quantity_kg
                                            }
                                            onChange={(e) =>
                                                checkoutForm.setData(
                                                    'quantity_kg',
                                                    Number(e.target.value)
                                                )
                                            }
                                            required
                                            className="w-full h-10 pl-3 pr-10 text-sm font-semibold bg-white border border-[#D1D5DB] rounded-lg focus:border-[#15803D] focus:outline-none tabular-nums"
                                        />
                                        <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                            kg
                                        </span>
                                    </div>
                                    {checkoutForm.errors.quantity_kg && (
                                        <p className="mt-1 text-xs text-red-600">
                                            {checkoutForm.errors.quantity_kg}
                                        </p>
                                    )}
                                </div>

                                <PriceCalculator
                                    farmerPricePerKg={Number(
                                        checkoutListing.farmer_price_per_kg
                                    )}
                                    quantityKg={checkoutForm.data.quantity_kg}
                                    showTotalEstimate={true}
                                    showEscrowNotice={true}
                                />
                            </form>
                        </div>

                        <div className="pt-4 mt-6 border-t border-[#E5E7EB] flex items-center justify-end gap-3">
                            <button
                                type="button"
                                onClick={() => setCheckoutListing(null)}
                                className="rounded-lg border border-[#E5E7EB] bg-white px-4 py-2.5 text-xs font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
                            >
                                Batal
                            </button>
                            <button
                                type="submit"
                                form="checkout-form"
                                disabled={checkoutForm.processing}
                                className="rounded-lg bg-[#15803D] hover:bg-[#166534] px-5 py-2.5 text-xs font-medium text-white disabled:opacity-50 transition-colors cursor-pointer"
                            >
                                {checkoutForm.processing
                                    ? 'Membuat Invoice...'
                                    : 'Lanjut Bayar via Xendit'}
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </AuthenticatedLayout>
    );
}
