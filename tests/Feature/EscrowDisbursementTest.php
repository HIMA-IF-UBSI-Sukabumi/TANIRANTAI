<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Str;
use Tests\TestCase;

class EscrowDisbursementTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
    }

    public function test_buyer_confirmation_completes_order_and_disburses_to_farmer_and_hub(): void
    {
        [$buyer, $order, $farmer, $hub] = $this->createOrder('DELIVERED', now()->subHour());
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/disbursements' => Http::response([
                'id' => 'disbursement_test_id',
                'status' => 'ACCEPTED',
            ]),
        ]);
        $this->travelTo('2026-12-10 09:00:00');

        $this->actingAs($buyer)
            ->post(route('buyer.orders.confirm', $order))
            ->assertRedirect()
            ->assertSessionHas('success', "Pesanan {$order->order_code} berhasil dikonfirmasi. Escrow sedang dicairkan ke Petani dan Hub.");

        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'COMPLETED',
            'completed_at' => '2026-12-10 09:00:00',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'recipient_user_id' => $farmer->user_id,
            'xendit_disbursement_id' => 'disbursement_test_id',
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'recipient_user_id' => $hub->user_id,
            'xendit_disbursement_id' => 'disbursement_test_id',
            'payout_status' => 'PROCESSING',
        ]);

        Http::assertSentCount(2);
        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://api.xendit.co/disbursements'
            && Str::isUuid($request->header('Idempotency-key')[0] ?? '')
            && $request['account_number'] === $farmer->bank_account_number
            && $request['amount'] === 2000);
        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://api.xendit.co/disbursements'
            && Str::isUuid($request->header('Idempotency-key')[0] ?? '')
            && $request['account_number'] === $hub->bank_account_number
            && $request['amount'] === 200);

        $this->actingAs($buyer)
            ->post(route('buyer.orders.confirm', $order))
            ->assertRedirect();

        Http::assertSentCount(2);
    }

    public function test_buyer_cannot_confirm_an_order_owned_by_another_buyer(): void
    {
        [$buyer, $order] = $this->createOrder('DELIVERED', now()->subHour());
        Http::preventStrayRequests();
        Http::fake(['api.xendit.co/disbursements' => Http::response(['id' => 'unexpected'])]);
        $otherBuyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($otherBuyer)
            ->post(route('buyer.orders.confirm', $order))
            ->assertNotFound();

        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'DELIVERED',
        ]);
        Http::assertNothingSent();
    }

    public function test_completed_xendit_disbursements_are_marked_complete(): void
    {
        [$buyer, $order] = $this->createOrder('DELIVERED', now()->subHour());
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/disbursements' => Http::response([
                'id' => 'completed_disbursement_test_id',
                'status' => 'COMPLETED',
            ]),
        ]);
        $this->travelTo('2026-12-10 09:00:00');

        $this->actingAs($buyer)
            ->post(route('buyer.orders.confirm', $order))
            ->assertRedirect();

        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'xendit_disbursement_id' => 'completed_disbursement_test_id',
            'payout_status' => 'COMPLETED',
            'disbursed_at' => '2026-12-10 09:00:00',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'xendit_disbursement_id' => 'completed_disbursement_test_id',
            'payout_status' => 'COMPLETED',
            'disbursed_at' => '2026-12-10 09:00:00',
        ]);
        Http::assertSentCount(2);
    }

    public function test_confirmation_rejects_an_order_that_is_not_delivered(): void
    {
        [$buyer, $order] = $this->createOrder('IN_TRANSIT', null);
        Http::preventStrayRequests();
        Http::fake(['api.xendit.co/disbursements' => Http::response(['id' => 'unexpected'])]);

        $this->actingAs($buyer)
            ->post(route('buyer.orders.confirm', $order))
            ->assertStatus(409);

        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'IN_TRANSIT',
            'completed_at' => null,
        ]);
        Http::assertNothingSent();
    }

    public function test_auto_release_disburses_only_delivered_orders_older_than_twelve_hours(): void
    {
        $this->travelTo('2026-12-10 09:00:00');
        [, $eligibleOrder] = $this->createOrder('DELIVERED', now()->subHours(12)->subSecond());
        [, $recentOrder] = $this->createOrder('DELIVERED', now()->subHours(12)->addSecond());
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/disbursements' => Http::response([
                'id' => 'auto_disbursement_test_id',
                'status' => 'ACCEPTED',
            ]),
        ]);
        $this->artisan('escrow:auto-release')
            ->expectsOutput('Escrow auto-release processed 1 order(s).')
            ->assertSuccessful();

        $this->assertDatabaseHas('pre_orders', [
            'id' => $eligibleOrder->id,
            'status' => 'COMPLETED',
        ]);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $recentOrder->id,
            'status' => 'DELIVERED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $eligibleOrder->id,
            'recipient_type' => 'FARMER',
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $recentOrder->id,
            'recipient_type' => 'FARMER',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        Http::assertSentCount(2);
    }

    /** @return array{User, PreOrder, FarmerProfile, GapoktanHub} */
    private function createOrder(string $status, ?Carbon $deliveredAt): array
    {
        $buyerUser = User::factory()->create(['role' => 'buyer']);
        $farmerUser = User::factory()->create(['role' => 'farmer']);
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Payout Test Hub',
            'leader_name' => 'Payout Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Payout Test Hub',
            'is_verified' => true,
        ]);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BNI',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Payout Test Farmer',
        ]);
        $listing = HarvestListing::query()->create([
            'farmer_profile_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Tomat',
            'estimated_harvest_date' => now()->addDay()->toDateString(),
            'total_quantity_kg' => 20,
            'remaining_stock_kg' => 0,
            'farmer_price_per_kg' => 100,
            'hub_fee_per_kg' => 10,
            'platform_fee_per_kg' => 5,
            'b2b_price_per_kg' => 115,
            'status' => 'FULLY_BOOKED',
        ]);
        $buyerProfile = BuyerProfile::query()->create([
            'user_id' => $buyerUser->id,
            'business_name' => 'Payout Test Buyer',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Payout Buyer',
            'pic_phone' => '081234567890',
        ]);
        $order = PreOrder::query()->create([
            'order_code' => 'TR-PAYOUT-'.(PreOrder::query()->count() + 1),
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyerProfile->id,
            'quantity_kg' => '20.00',
            'total_farmer_amount' => '2000.00',
            'total_hub_fee' => '200.00',
            'total_platform_fee' => '100.00',
            'grand_total' => '2300.00',
            'status' => $status,
            'delivered_at' => $deliveredAt,
        ]);

        foreach ([
            [
                'recipient_type' => 'FARMER',
                'recipient_user_id' => $farmerUser->id,
                'amount' => '2000.00',
            ],
            [
                'recipient_type' => 'GAPOKTAN',
                'recipient_user_id' => $hubUser->id,
                'amount' => '200.00',
            ],
        ] as $allocation) {
            EscrowAndPayoutLedger::query()->create([
                'pre_order_id' => $order->id,
                ...$allocation,
                'payout_status' => 'HELD_IN_ESCROW',
            ]);
        }

        return [$buyerUser, $order, $farmer, $hub];
    }
}
