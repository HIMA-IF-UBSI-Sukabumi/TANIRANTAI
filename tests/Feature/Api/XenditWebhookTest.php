<?php

namespace Tests\Feature\Api;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class XenditWebhookTest extends TestCase
{
    use RefreshDatabase;

    private const CALLBACK_TOKEN = 'xnd_webhook_test_token';

    public function test_paid_callback_transitions_order_and_creates_escrow_allocations(): void
    {
        [$preOrder, $farmerUser, $hubUser, $adminUser] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $response = $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'external_id' => $preOrder->order_code,
                'status' => 'PAID',
                'payment_id' => 'pay_webhook_test',
            ]);

        $response->assertOk()
            ->assertJsonPath('message', 'Payment processed.');
        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PRE_ORDERED',
            'xendit_payment_id' => 'pay_webhook_test',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 3);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'recipient_type' => 'FARMER',
            'recipient_user_id' => $farmerUser->id,
            'amount' => '2000.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'recipient_type' => 'GAPOKTAN',
            'recipient_user_id' => $hubUser->id,
            'amount' => '200.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'recipient_type' => 'PLATFORM_FEE',
            'recipient_user_id' => $adminUser->id,
            'amount' => '100.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
    }

    public function test_repeated_paid_callback_does_not_duplicate_escrow_allocations(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);
        $payload = [
            'external_id' => $preOrder->order_code,
            'status' => 'PAID',
        ];

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk();
        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Payment already processed.');

        $this->assertDatabaseCount('escrow_and_payout_ledgers', 3);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PRE_ORDERED',
        ]);
    }

    public function test_callback_with_invalid_token_is_forbidden_without_changes(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', 'invalid-token')
            ->postJson(route('webhooks.xendit'), [
                'external_id' => $preOrder->order_code,
                'status' => 'PAID',
            ])
            ->assertForbidden();

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PENDING_PAYMENT',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 0);
    }

    public function test_non_paid_callback_is_acknowledged_without_changing_order(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'external_id' => $preOrder->order_code,
                'status' => 'PENDING',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Callback ignored.');

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PENDING_PAYMENT',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 0);
    }

    /** @return array{PreOrder, User, User, User} */
    private function createPreOrder(): array
    {
        $buyerUser = User::factory()->create(['role' => 'buyer']);
        $farmerUser = User::factory()->create(['role' => 'farmer']);
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $adminUser = User::factory()->create(['role' => 'admin']);

        $buyerProfile = BuyerProfile::query()->create([
            'user_id' => $buyerUser->id,
            'business_name' => 'Webhook Test Buyer',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Webhook No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Webhook Buyer',
            'pic_phone' => '081234567890',
        ]);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Webhook Test Hub',
            'leader_name' => 'Webhook Leader',
            'address_text' => 'Desa Webhook',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Webhook Hub',
            'is_verified' => true,
        ]);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Webhook Farmer',
        ]);
        $listing = HarvestListing::query()->create([
            'farmer_profile_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Tomat Webhook',
            'estimated_harvest_date' => now()->addDays(7)->toDateString(),
            'total_quantity_kg' => 20,
            'remaining_stock_kg' => 20,
            'farmer_price_per_kg' => 100,
            'hub_fee_per_kg' => 10,
            'platform_fee_per_kg' => 5,
            'b2b_price_per_kg' => 115,
            'status' => 'ACTIVE',
        ]);
        $preOrder = PreOrder::query()->create([
            'order_code' => 'TR-WEBHOOK-ORDER-001',
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyerProfile->id,
            'quantity_kg' => '20.00',
            'total_farmer_amount' => '2000.00',
            'total_hub_fee' => '200.00',
            'total_platform_fee' => '100.00',
            'grand_total' => '2300.00',
            'status' => 'PENDING_PAYMENT',
            'xendit_invoice_id' => 'inv_webhook_test',
        ]);

        return [$preOrder, $farmerUser, $hubUser, $adminUser];
    }
}
