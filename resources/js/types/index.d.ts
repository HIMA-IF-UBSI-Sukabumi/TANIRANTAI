export type UserRole = 'admin' | 'farmer' | 'gapoktan_admin' | 'buyer';

export interface User {
    id: string;
    name: string;
    email: string;
    role: UserRole;
    phone_number: string | null;
}

export type GapoktanVerificationStatus =
    | 'missing'
    | 'pending'
    | 'rejected'
    | 'approved';

export interface GapoktanHubVerificationState {
    verification_status: GapoktanVerificationStatus;
    verification_note: string | null;
    is_verified: boolean;
}

export interface GapoktanHub {
    id: string;
    user_id: string;
    hub_name: string;
    leader_name: string;
    address_text: string;
    latitude: string;
    longitude: string;
    bank_code: string;
    bank_account_number: string;
    bank_account_holder: string;
    is_verified: boolean;
    dispute_rate: string;
}

export interface FarmerProfile {
    id: string;
    user_id: string;
    gapoktan_hub_id: string;
    land_area_m2: number;
    commodity_specialty: string;
    bank_code: string;
    bank_account_number: string;
    bank_account_holder: string;
}

export type BusinessType = 'CAFE' | 'RESTAURANT' | 'CATERING' | 'HOTEL' | 'RETAIL';

export interface BuyerProfile {
    id: string;
    user_id: string;
    business_name: string;
    business_type: BusinessType;
    outlet_address: string;
    latitude: string;
    longitude: string;
    pic_name: string;
    pic_phone: string;
}

export type HarvestListingStatus = 'ACTIVE' | 'FULLY_BOOKED' | 'COMPLETED' | 'CANCELLED';

export interface HarvestListing {
    id: string;
    farmer_profile_id: string;
    gapoktan_hub_id: string;
    commodity_name: string;
    estimated_harvest_date: string;
    total_quantity_kg: string;
    remaining_stock_kg: string;
    farmer_price_per_kg: string;
    hub_fee_per_kg: string;
    platform_fee_per_kg: string;
    b2b_price_per_kg: string;
    status: HarvestListingStatus;
}

export type PreOrderStatus =
    | 'PENDING_PAYMENT'
    | 'PRE_ORDERED'
    | 'HARVESTED'
    | 'QC_VERIFIED'
    | 'IN_TRANSIT'
    | 'DELIVERED'
    | 'DISPUTED'
    | 'COMPLETED'
    | 'CANCELLED';

export interface PreOrder {
    id: string;
    order_code: string;
    harvest_listing_id: string;
    buyer_profile_id: string;
    quantity_kg: string;
    total_farmer_amount: string;
    total_hub_fee: string;
    total_platform_fee: string;
    grand_total: string;
    status: PreOrderStatus;
    xendit_invoice_id: string | null;
    xendit_payment_id: string | null;
    xendit_payment_url: string | null;
    delivered_at: string | null;
    completed_at: string | null;
}

export interface HubQcReport {
    id: string;
    pre_order_id: string;
    inspector_user_id: string;
    gross_weight_kg: string;
    grade_a_weight_kg: string;
    grade_b_weight_kg: string;
    reject_weight_kg: string;
    qc_photo_url: string;
    inspection_notes: string | null;
    inspected_at: string;
}

export interface DeliveryProof {
    id: string;
    pre_order_id: string;
    courier_name: string;
    recipient_name: string;
    pod_photo_url: string;
    latitude: string;
    longitude: string;
    received_at: string;
}

export type DisputeReasonCategory =
    | 'QUALITY_MISMATCH'
    | 'QUANTITY_SHORTAGE'
    | 'DAMAGED_GOODS'
    | 'LATE_DELIVERY';

export type DisputeStatus = 'PENDING_REVIEW' | 'RESOLVED_REFUND' | 'RESOLVED_REJECTED';

export interface Dispute {
    id: string;
    pre_order_id: string;
    buyer_user_id: string;
    reason_category: DisputeReasonCategory;
    description: string;
    evidence_photo_url: string;
    status: DisputeStatus;
    refund_amount_buyer: string;
    xendit_refund_id: string | null;
    admin_notes: string | null;
    resolved_at: string | null;
}

export type RecipientType = 'FARMER' | 'GAPOKTAN' | 'PLATFORM_FEE';
export type PayoutStatus = 'HELD_IN_ESCROW' | 'PROCESSING' | 'COMPLETED' | 'FAILED';

export interface EscrowAndPayoutLedger {
    id: string;
    pre_order_id: string;
    recipient_type: RecipientType;
    recipient_user_id: string;
    amount: string;
    xendit_disbursement_id: string | null;
    payout_status: PayoutStatus;
    disbursed_at: string | null;
}

export type PageProps<T extends Record<string, unknown> = Record<string, unknown>> = T & {
    auth: {
        user: User | null;
    };
    flash?: {
        success?: string | null;
        error?: string | null;
        warning?: string | null;
    };
    gapoktanHubVerification?: GapoktanHubVerificationState | null;
    [key: string]: unknown;
};
