import { PayoutStatus, PreOrderStatus } from '@/types';

export type StatusValue = PreOrderStatus | PayoutStatus;

interface StatusStyle {
    label: string;
    badgeClass: string;
    dotClass: string;
}

const PRE_ORDER_STATUS_MAP: Record<PreOrderStatus, StatusStyle> = {
    PENDING_PAYMENT: {
        label: 'Menunggu Pembayaran',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        dotClass: 'bg-amber-500',
    },
    PRE_ORDERED: {
        label: 'Pre-Order Terkonfirmasi',
        badgeClass: 'bg-[#F0FDF4] text-[#15803D] border-[#DCFCE7]',
        dotClass: 'bg-[#15803D]',
    },
    HARVESTED: {
        label: 'Sudah Dipanen',
        badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200',
        dotClass: 'bg-emerald-500',
    },
    QC_VERIFIED: {
        label: 'Lolos QC Hub',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        dotClass: 'bg-sky-500',
    },
    IN_TRANSIT: {
        label: 'Dalam Pengiriman',
        badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
        dotClass: 'bg-indigo-500',
    },
    DELIVERED: {
        label: 'Tiba di Outlet',
        badgeClass: 'bg-teal-50 text-teal-700 border-teal-200',
        dotClass: 'bg-teal-500',
    },
    DISPUTED: {
        label: 'Dalam Sengketa',
        badgeClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
        dotClass: 'bg-[#B91C1C]',
    },
    COMPLETED: {
        label: 'Selesai',
        badgeClass: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
        dotClass: 'bg-[#15803D]',
    },
    CANCELLED: {
        label: 'Dibatalkan',
        badgeClass: 'bg-[#F3F4F6] text-[#374151] border-[#E5E7EB]',
        dotClass: 'bg-gray-400',
    },
};

const PAYOUT_STATUS_MAP: Record<PayoutStatus, StatusStyle> = {
    HELD_IN_ESCROW: {
        label: 'Ditahan di Escrow',
        badgeClass: 'bg-amber-50 text-amber-800 border-amber-200',
        dotClass: 'bg-amber-500',
    },
    PROCESSING: {
        label: 'Memproses Pencairan',
        badgeClass: 'bg-sky-50 text-sky-700 border-sky-200',
        dotClass: 'bg-sky-500',
    },
    COMPLETED: {
        label: 'Dana Dicairkan',
        badgeClass: 'bg-[#ECFDF5] text-[#15803D] border-[#A7F3D0]',
        dotClass: 'bg-[#15803D]',
    },
    FAILED: {
        label: 'Pencairan Gagal',
        badgeClass: 'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA]',
        dotClass: 'bg-[#B91C1C]',
    },
};

export interface StatusBadgeProps {
    status: StatusValue;
    variant?: 'order' | 'payout';
    size?: 'sm' | 'md';
    showDot?: boolean;
    className?: string;
}

export default function StatusBadge({
    status,
    variant,
    size = 'sm',
    showDot = true,
    className = '',
}: StatusBadgeProps) {
    const resolvedStyle: StatusStyle =
        variant === 'payout' && status in PAYOUT_STATUS_MAP
            ? PAYOUT_STATUS_MAP[status as PayoutStatus]
            : variant === 'order' && status in PRE_ORDER_STATUS_MAP
              ? PRE_ORDER_STATUS_MAP[status as PreOrderStatus]
              : status in PRE_ORDER_STATUS_MAP
                ? PRE_ORDER_STATUS_MAP[status as PreOrderStatus]
                : PAYOUT_STATUS_MAP[status as PayoutStatus];

    const sizeClasses =
        size === 'md' ? 'px-3 py-1 text-xs' : 'px-2.5 py-0.5 text-[11px]';

    return (
        <span
            className={`inline-flex items-center gap-1.5 rounded-full border font-medium whitespace-nowrap ${sizeClasses} ${resolvedStyle.badgeClass} ${className}`}
        >
            {showDot && (
                <span
                    className={`h-1.5 w-1.5 rounded-full shrink-0 ${resolvedStyle.dotClass}`}
                    aria-hidden="true"
                />
            )}
            <span>{resolvedStyle.label}</span>
        </span>
    );
}
