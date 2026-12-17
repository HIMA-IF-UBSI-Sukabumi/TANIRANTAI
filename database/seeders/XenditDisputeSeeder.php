<?php

namespace Database\Seeders;

use App\Models\BuyerProfile;
use App\Models\DeliveryProof;
use App\Models\Dispute;
use App\Models\EscrowAndPayoutLedger;
use App\Models\HarvestListing;
use App\Models\HubQcReport;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Database\Seeder;

class XenditDisputeSeeder extends Seeder
{
    public function run(): void
    {
        $buyer = BuyerProfile::query()
            ->whereHas('user', fn ($query) => $query->where('email', 'buyer@tanirantai.id'))
            ->firstOrFail();
        $listing = HarvestListing::query()
            ->with(['farmerProfile', 'gapoktanHub'])
            ->where('commodity_name', 'Tomat Servo')
            ->firstOrFail();
        $admin = User::query()->where('email', 'admin@tanirantai.id')->firstOrFail();

        $quantityKg = 20;
        $farmerAmount = (float) $listing->farmer_price_per_kg * $quantityKg;
        $hubAmount = (float) $listing->hub_fee_per_kg * $quantityKg;
        $platformFee = (float) $listing->platform_fee_per_kg * $quantityKg;
        $orderCode = 'TR-XENDIT-DISPUTE-TEST-001';

        $order = PreOrder::updateOrCreate(
            ['order_code' => $orderCode],
            [
                'harvest_listing_id' => $listing->id,
                'buyer_profile_id' => $buyer->id,
                'quantity_kg' => $quantityKg,
                'total_farmer_amount' => $farmerAmount,
                'total_hub_fee' => $hubAmount,
                'total_platform_fee' => $platformFee,
                'grand_total' => $farmerAmount + $hubAmount + $platformFee,
                'status' => 'DISPUTED',
                'xendit_invoice_id' => 'inv_test_fixture_replace_before_refund',
                'xendit_payment_id' => 'pay_test_fixture_replace_before_refund',
                'xendit_payment_url' => null,
                'delivered_at' => now()->subHours(2),
                'completed_at' => null,
            ],
        );

        HubQcReport::updateOrCreate(
            ['pre_order_id' => $order->id],
            [
                'inspector_user_id' => $listing->gapoktanHub->user_id,
                'gross_weight_kg' => 22,
                'grade_a_weight_kg' => 20,
                'grade_b_weight_kg' => 1,
                'reject_weight_kg' => 1,
                'qc_photo_url' => 'https://placehold.co/800x600?text=Xendit+Dispute+QC',
                'inspection_notes' => 'Fixture sengketa untuk pengujian Xendit.',
                'inspected_at' => now()->subHours(4),
            ],
        );

        DeliveryProof::updateOrCreate(
            ['pre_order_id' => $order->id],
            [
                'courier_name' => 'Kurir Test Xendit',
                'recipient_name' => $buyer->pic_name,
                'pod_photo_url' => 'https://placehold.co/800x600?text=Xendit+Dispute+POD',
                'latitude' => $buyer->latitude,
                'longitude' => $buyer->longitude,
                'received_at' => $order->delivered_at,
            ],
        );

        Dispute::updateOrCreate(
            ['pre_order_id' => $order->id],
            [
                'buyer_user_id' => $buyer->user_id,
                'reason_category' => 'DAMAGED_GOODS',
                'description' => 'Fixture sengketa untuk menguji alur refund Xendit.',
                'evidence_photo_url' => 'https://placehold.co/800x600?text=Xendit+Dispute+Evidence',
                'status' => 'PENDING_REVIEW',
                'refund_amount_buyer' => 0,
                'xendit_refund_id' => null,
                'xendit_refund_status' => null,
                'admin_notes' => null,
                'resolved_at' => null,
            ],
        );

        $ledgers = [
            ['FARMER', $listing->farmerProfile->user_id, $farmerAmount],
            ['GAPOKTAN', $listing->gapoktanHub->user_id, $hubAmount],
            ['PLATFORM_FEE', $admin->id, $platformFee],
        ];

        foreach ($ledgers as [$recipientType, $recipientUserId, $amount]) {
            EscrowAndPayoutLedger::updateOrCreate(
                [
                    'pre_order_id' => $order->id,
                    'recipient_type' => $recipientType,
                ],
                [
                    'recipient_user_id' => $recipientUserId,
                    'amount' => number_format($amount, 2, '.', ''),
                    'xendit_disbursement_id' => null,
                    'payout_status' => 'HELD_IN_ESCROW',
                    'disbursed_at' => null,
                ],
            );
        }
    }
}
