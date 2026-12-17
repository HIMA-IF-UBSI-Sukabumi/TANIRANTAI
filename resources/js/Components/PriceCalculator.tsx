import { ShieldCheck } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';

export interface PriceBreakdown {
    farmerPricePerKg: number;
    hubFeePerKg: number;
    platformFeePerKg: number;
    b2bPricePerKg: number;
    quantityKg: number;
    totalFarmerAmount: number;
    totalHubFee: number;
    totalPlatformFee: number;
    grandTotal: number;
}

export interface PriceCalculatorProps {
    farmerPricePerKg: number;
    quantityKg?: number;
    hubFeeRate?: number;
    platformFeeRate?: number;
    editable?: boolean;
    showTotalEstimate?: boolean;
    showEscrowNotice?: boolean;
    onFarmerPriceChange?: (price: number) => void;
    onQuantityChange?: (quantityKg: number) => void;
    onCalculated?: (breakdown: PriceBreakdown) => void;
    className?: string;
}

function formatRupiah(amount: number): string {
    return `Rp ${new Intl.NumberFormat('id-ID').format(Math.round(amount))}`;
}

export function calculateSplitPricing(
    farmerPricePerKg: number,
    quantityKg = 1,
    hubFeeRate = 0.1,
    platformFeeRate = 0.05
): PriceBreakdown {
    const safeFarmerPrice = Number.isFinite(farmerPricePerKg)
        ? Math.max(0, farmerPricePerKg)
        : 0;
    const safeQuantity = Number.isFinite(quantityKg)
        ? Math.max(0, quantityKg)
        : 0;

    const hubFeePerKg = Math.round(safeFarmerPrice * hubFeeRate);
    const platformFeePerKg = Math.round(safeFarmerPrice * platformFeeRate);
    const b2bPricePerKg = safeFarmerPrice + hubFeePerKg + platformFeePerKg;

    const totalFarmerAmount = Math.round(safeFarmerPrice * safeQuantity);
    const totalHubFee = Math.round(hubFeePerKg * safeQuantity);
    const totalPlatformFee = Math.round(platformFeePerKg * safeQuantity);
    const grandTotal = Math.round(b2bPricePerKg * safeQuantity);

    return {
        farmerPricePerKg: safeFarmerPrice,
        hubFeePerKg,
        platformFeePerKg,
        b2bPricePerKg,
        quantityKg: safeQuantity,
        totalFarmerAmount,
        totalHubFee,
        totalPlatformFee,
        grandTotal,
    };
}

export default function PriceCalculator({
    farmerPricePerKg,
    quantityKg = 1,
    hubFeeRate = 0.1,
    platformFeeRate = 0.05,
    editable = false,
    showTotalEstimate = true,
    showEscrowNotice = true,
    onFarmerPriceChange,
    onQuantityChange,
    onCalculated,
    className = '',
}: PriceCalculatorProps) {
    const [internalPrice, setInternalPrice] = useState<number>(farmerPricePerKg);
    const [internalQty, setInternalQty] = useState<number>(quantityKg);

    useEffect(() => {
        setInternalPrice(farmerPricePerKg);
    }, [farmerPricePerKg]);

    useEffect(() => {
        setInternalQty(quantityKg);
    }, [quantityKg]);

    const activePrice = onFarmerPriceChange ? farmerPricePerKg : internalPrice;
    const activeQty = onQuantityChange ? quantityKg : internalQty;

    const breakdown = useMemo(
        () =>
            calculateSplitPricing(
                activePrice,
                activeQty,
                hubFeeRate,
                platformFeeRate
            ),
        [activePrice, activeQty, hubFeeRate, platformFeeRate]
    );

    useEffect(() => {
        onCalculated?.(breakdown);
    }, [breakdown, onCalculated]);

    const handlePriceInput = (rawValue: string) => {
        const numeric = Number(rawValue.replace(/[^\d]/g, ''));
        const nextPrice = Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
        if (onFarmerPriceChange) {
            onFarmerPriceChange(nextPrice);
        } else {
            setInternalPrice(nextPrice);
        }
    };

    const handleQuantityInput = (rawValue: string) => {
        const numeric = Number(rawValue);
        const nextQty = Number.isFinite(numeric) ? Math.max(0, numeric) : 0;
        if (onQuantityChange) {
            onQuantityChange(nextQty);
        } else {
            setInternalQty(nextQty);
        }
    };

    const hubPercent = Math.round(hubFeeRate * 100);
    const platformPercent = Math.round(platformFeeRate * 100);

    return (
        <div
            className={`bg-white border border-[#E5E7EB] rounded-lg p-5 space-y-4 ${className}`}
        >
            {editable && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                        <label
                            htmlFor="calc-farmer-price"
                            className="block text-xs font-medium text-gray-700"
                        >
                            Harga Bersih Petani
                        </label>
                        <div className="mt-1 relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs font-medium text-gray-500">
                                Rp
                            </span>
                            <input
                                id="calc-farmer-price"
                                type="text"
                                inputMode="numeric"
                                value={activePrice || ''}
                                onChange={(e) => handlePriceInput(e.target.value)}
                                placeholder="0"
                                className="w-full h-10 pl-9 pr-12 text-sm font-semibold text-gray-900 bg-white border border-[#E5E7EB] rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                / kg
                            </span>
                        </div>
                    </div>

                    <div>
                        <label
                            htmlFor="calc-quantity-kg"
                            className="block text-xs font-medium text-gray-700"
                        >
                            Estimasi Kuantitas
                        </label>
                        <div className="mt-1 relative">
                            <input
                                id="calc-quantity-kg"
                                type="number"
                                min={0}
                                step="0.5"
                                value={activeQty || ''}
                                onChange={(e) => handleQuantityInput(e.target.value)}
                                placeholder="0"
                                className="w-full h-10 pl-3 pr-10 text-sm font-semibold text-gray-900 bg-white border border-[#E5E7EB] rounded focus:outline-none focus:border-[#15803D] tabular-nums"
                            />
                            <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">
                                kg
                            </span>
                        </div>
                    </div>
                </div>
            )}

            <p className="rounded-md border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                Harga kontrak berlaku untuk berat Grade A. Berat Grade B dan Reject dicatat untuk dokumentasi kualitas hub.
            </p>

            <div className="bg-[#F9FAFB] border border-[#E5E7EB] rounded-lg p-4 space-y-2.5">
                <div className="flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-gray-500">
                    <span>Simulasi Split-Pricing</span>
                    <span className="text-[#15803D]">Transparan</span>
                </div>

                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-700">Harga Bersih Petani</span>
                    <span className="font-semibold text-gray-900 tabular-nums">
                        {formatRupiah(breakdown.farmerPricePerKg)} / kg
                    </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                        Biaya Sortir &amp; Logistik Hub Gapoktan ({hubPercent}%)
                    </span>
                    <span className="text-gray-700 tabular-nums">
                        + {formatRupiah(breakdown.hubFeePerKg)} / kg
                    </span>
                </div>

                <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">
                        Biaya Platform &amp; Escrow ({platformPercent}%)
                    </span>
                    <span className="text-gray-700 tabular-nums">
                        + {formatRupiah(breakdown.platformFeePerKg)} / kg
                    </span>
                </div>

                <div className="border-t border-[#E5E7EB] pt-3 mt-2 flex items-baseline justify-between gap-4">
                    <div>
                        <div className="text-xs font-semibold text-gray-900">
                            Harga Jual B2B
                        </div>
                        {showTotalEstimate && breakdown.quantityKg > 0 && (
                            <div className="text-[11px] text-[#15803D] font-medium mt-0.5 tabular-nums">
                                Pendapatan bersih petani:{' '}
                                <span className="font-semibold">
                                    {formatRupiah(breakdown.totalFarmerAmount)}
                                </span>
                            </div>
                        )}
                    </div>

                    <div className="text-right">
                        <div className="text-base font-bold text-[#15803D] tabular-nums">
                            {formatRupiah(breakdown.b2bPricePerKg)} / kg
                        </div>
                        {showTotalEstimate && breakdown.quantityKg > 0 && (
                            <div className="text-[11px] text-gray-500 tabular-nums">
                                Total {breakdown.quantityKg} kg:{' '}
                                {formatRupiah(breakdown.grandTotal)}
                            </div>
                        )}
                    </div>
                </div>
            </div>

            {showEscrowNotice && (
                <div className="rounded-md p-3 bg-[#F0FDF4] border border-[#DCFCE7] flex items-start gap-2 text-xs text-[#15803D]">
                    <ShieldCheck className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>
                        100% dana pre-order ditahan aman di rekening escrow hingga
                        barang lolos QC dan diterima oleh pembeli B2B.
                    </span>
                </div>
            )}
        </div>
    );
}
