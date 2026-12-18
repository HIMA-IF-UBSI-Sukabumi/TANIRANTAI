<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\Dispute;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\Request;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Tests\TestCase;

class DisputeControllerTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
    }

    public function test_buyer_can_submit_dispute_within_twelve_hours_and_freeze_auto_release(): void
    {
        $this->travelTo('2026-12-14 18:00:00');
        [$buyer, $order] = $this->createOrder('DELIVERED', now()->subHours(12));
        Storage::fake('public');

        $this->actingAs($buyer)->post(route('buyer.orders.dispute', $order), [
            'reason_category' => 'DAMAGED_GOODS',
            'description' => 'Barang diterima dalam keadaan rusak.',
            'evidence_photo' => UploadedFile::fake()->create('damage.jpg', 100, 'image/jpeg'),
        ])->assertRedirect()
            ->assertSessionHas('success', 'Komplain berhasil dikirim dan sedang menunggu keputusan mediasi admin.');

        $order->refresh();
        $this->assertSame('DISPUTED', $order->status);
        $this->assertDatabaseHas('disputes', [
            'pre_order_id' => $order->id,
            'buyer_user_id' => $buyer->id,
            'reason_category' => 'DAMAGED_GOODS',
            'status' => 'PENDING_REVIEW',
        ]);
        $dispute = $order->dispute;
        $this->assertStringStartsWith('/storage/dispute-evidence/', $dispute->evidence_photo_url);
        Storage::disk('public')->assertExists(substr($dispute->evidence_photo_url, strlen('/storage/')));

        Http::preventStrayRequests();
        $this->artisan('escrow:auto-release')->assertSuccessful();
        Http::assertNothingSent();
    }

    public function test_buyer_cannot_submit_dispute_after_twelve_hour_window_or_for_another_buyer_order(): void
    {
        $this->travelTo('2026-12-14 18:00:00');
        [$buyer, $order] = $this->createOrder('DELIVERED', now()->subHours(12)->subSecond());
        $payload = [
            'reason_category' => 'DAMAGED_GOODS',
            'description' => 'Barang rusak.',
            'evidence_photo' => UploadedFile::fake()->create('damage.jpg', 100, 'image/jpeg'),
        ];

        $this->actingAs($buyer)
            ->post(route('buyer.orders.dispute', $order), $payload)
            ->assertStatus(409);

        $otherBuyer = User::factory()->create(['role' => 'buyer']);
        $this->actingAs($otherBuyer)
            ->post(route('buyer.orders.dispute', $order), $payload)
            ->assertNotFound();

        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'DELIVERED',
        ]);
        $this->assertDatabaseMissing('disputes', ['pre_order_id' => $order->id]);
    }

    public function test_admin_refund_returns_partial_amount_and_disburses_remaining_escrow(): void
    {
        $this->travelTo('2026-12-14 18:00:00');
        [$buyer, $order, $hub] = $this->createOrder('DISPUTED', now()->subHours(2), true);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $this->addDeliveredOrders($order, 18);
        $admin = User::factory()->create(['role' => 'admin']);
        config(['services.xendit.webhook_token' => 'xnd_webhook_test_token']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response([
                'refund_id' => 'rfd-dispute-001',
                'status' => 'PENDING',
            ]),
            'api.xendit.co/disbursements' => Http::sequence()
                ->push(['id' => 'farmer_payout_001', 'status' => 'ACCEPTED'])
                ->push(['id' => 'hub_payout_001', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '110.00',
            'admin_notes' => 'Refund parsial disetujui.',
        ])->assertRedirect()
            ->assertSessionHas('success', 'Permintaan refund diajukan ke Xendit. Sisa escrow akan dicairkan setelah refund berhasil.');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '110.00',
            'xendit_refund_id' => 'rfd-dispute-001',
            'xendit_refund_status' => 'PENDING',
            'admin_notes' => 'Refund parsial disetujui.',
        ]);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'COMPLETED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'amount' => '1900.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'amount' => '190.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'dispute_rate' => '5.26',
            'is_verified' => false,
        ]);

        Http::assertSentCount(1);
        Http::assertSent(fn (Request $request): bool => $request->url() === 'https://api.xendit.co/v3/refunds'
            && $request->hasHeader('api-version', '2024-11-11')
            && $request['reference_id'] === $dispute->getKey()
            && $request['payment_id'] === 'py-dispute-order'
            && $request['amount'] === 110
            && $request['reason'] === 'REQUESTED_BY_CUSTOMER'
            && $request['metadata']['order_id'] === $order->getKey());

        $this->withHeader('x-callback-token', 'xnd_webhook_test_token')
            ->postJson(route('webhooks.xendit'), [
                'event' => 'refund.succeeded',
                'data' => [
                    'refund_id' => 'rfd-dispute-001',
                    'status' => 'SUCCEEDED',
                ],
            ])->assertOk()
            ->assertJsonPath('message', 'Refund status updated.');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'xendit_refund_status' => 'SUCCEEDED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'amount' => '1900.00',
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'amount' => '190.00',
            'payout_status' => 'PROCESSING',
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '110.00',
        ])->assertRedirect();

        Http::assertSentCount(3);
    }

    public function test_immediately_succeeded_v3_refund_starts_remaining_payouts(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHour(), true);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response([
                'refund_id' => 'rfd-dispute-succeeded',
                'status' => 'SUCCEEDED',
            ]),
            'api.xendit.co/disbursements' => Http::sequence()
                ->push(['id' => 'farmer_payout_succeeded', 'status' => 'ACCEPTED'])
                ->push(['id' => 'hub_payout_succeeded', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
        ])->assertRedirect();

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'xendit_refund_id' => 'rfd-dispute-succeeded',
            'xendit_refund_status' => 'SUCCEEDED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'payout_status' => 'PROCESSING',
        ]);

        Http::assertSentCount(3);
    }

    public function test_hub_remains_verified_when_dispute_rate_is_exactly_five_percent(): void
    {
        [$buyer, $order, $hub] = $this->createOrder('DISPUTED', now()->subHour(), true);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $this->addDeliveredOrders($order, 19);
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response([
                'refund_id' => 'rfd-dispute-005',
                'status' => 'PENDING',
            ]),
            'api.xendit.co/disbursements' => Http::sequence()
                ->push(['id' => 'farmer_payout_005', 'status' => 'ACCEPTED'])
                ->push(['id' => 'hub_payout_005', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
        ])->assertRedirect();

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'dispute_rate' => '5.00',
            'is_verified' => true,
        ]);
        Http::assertSentCount(1);
    }

    public function test_admin_rejection_disburses_full_escrow_without_refund(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHour());
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/disbursements' => Http::sequence()
                ->push(['id' => 'farmer_payout_full', 'status' => 'ACCEPTED'])
                ->push(['id' => 'hub_payout_full', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REJECTED',
            'admin_notes' => 'Bukti tidak mendukung klaim.',
        ])->assertRedirect()
            ->assertSessionHas('success', 'Sengketa selesai: komplain ditolak dan escrow dicairkan penuh.');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'RESOLVED_REJECTED',
            'refund_amount_buyer' => '0.00',
        ]);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'COMPLETED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'amount' => '2000.00',
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'amount' => '200.00',
            'payout_status' => 'PROCESSING',
        ]);
        Http::assertSentCount(2);
    }

    public function test_buyer_cannot_resolve_a_dispute_as_an_admin(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHour());
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        Http::preventStrayRequests();
        Http::fake(['api.xendit.co/disbursements' => Http::response(['id' => 'unexpected'])]);

        $this->actingAs($buyer)
            ->post(route('admin.disputes.resolve', $dispute), [
                'decision' => 'RESOLVED_REJECTED',
            ])
            ->assertRedirect(route('buyer.catalog'));

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'PENDING_REVIEW',
        ]);
        Http::assertNothingSent();
    }

    public function test_refund_resolution_requires_a_payment_id_not_only_an_invoice_id(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHour(), true);
        $order->update(['xendit_payment_id' => null]);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response(['refund_id' => 'unexpected']),
            'api.xendit.co/disbursements' => Http::response(['id' => 'unexpected', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
        ])->assertStatus(409);

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'PENDING_REVIEW',
        ]);

        Http::assertNothingSent();
    }

    public function test_refund_resolution_rejects_an_amount_above_available_escrow(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHour(), true);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response(['refund_id' => 'unexpected']),
            'api.xendit.co/disbursements' => Http::response(['id' => 'unexpected', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '2200.01',
        ])->assertSessionHasErrors('refund_amount_buyer');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'PENDING_REVIEW',
        ]);
        Http::assertNothingSent();
    }

    public function test_auto_release_does_not_pay_out_until_a_dispute_refund_is_accepted(): void
    {
        [$buyer, $order] = $this->createOrder('DISPUTED', now()->subHours(13), true);
        $dispute = $this->createDispute($order, $buyer, 'PENDING_REVIEW');
        $admin = User::factory()->create(['role' => 'admin']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v3/refunds' => Http::response(['message' => 'Refund failed'], 500),
            'api.xendit.co/disbursements' => Http::response(['id' => 'unexpected', 'status' => 'ACCEPTED']),
        ]);

        $this->actingAs($admin)->post(route('admin.disputes.resolve', $dispute), [
            'decision' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
        ])->assertServerError();

        $this->artisan('escrow:auto-release')
            ->expectsOutput('Escrow auto-release processed 0 order(s).')
            ->assertSuccessful();

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'status' => 'RESOLVED_REFUND',
            'xendit_refund_id' => null,
        ]);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'COMPLETED',
        ]);
        Http::assertSentCount(1);
    }

    /** @return array{User, PreOrder, GapoktanHub, HarvestListing} */
    private function createOrder(string $status, ?Carbon $deliveredAt = null, bool $withInvoiceId = false): array
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $farmerUser = User::factory()->create(['role' => 'farmer']);
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Sengketa Test Hub',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Sengketa Test Hub',
            'is_verified' => true,
        ]);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BNI',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Sengketa Test Farmer',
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
            'user_id' => $buyer->id,
            'business_name' => 'Sengketa Test Buyer',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Test Buyer',
            'pic_phone' => '081234567890',
        ]);
        $order = PreOrder::query()->create([
            'order_code' => 'TR-DISPUTE-'.Str::upper(Str::random(8)),
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyerProfile->id,
            'quantity_kg' => '20.00',
            'total_farmer_amount' => '2000.00',
            'total_hub_fee' => '200.00',
            'total_platform_fee' => '100.00',
            'grand_total' => '2300.00',
            'status' => $status,
            'xendit_invoice_id' => $withInvoiceId ? 'inv_dispute_order' : null,
            'xendit_payment_id' => $withInvoiceId ? 'py-dispute-order' : null,
            'delivered_at' => $deliveredAt ?? now()->subHour(),
        ]);
        EscrowAndPayoutLedger::query()->create([
            'pre_order_id' => $order->id,
            'recipient_type' => 'FARMER',
            'recipient_user_id' => $farmerUser->id,
            'amount' => '2000.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        EscrowAndPayoutLedger::query()->create([
            'pre_order_id' => $order->id,
            'recipient_type' => 'GAPOKTAN',
            'recipient_user_id' => $hubUser->id,
            'amount' => '200.00',
            'payout_status' => 'HELD_IN_ESCROW',
        ]);

        return [$buyer, $order, $hub, $listing];
    }

    private function createDispute(PreOrder $order, User $buyer, string $status): Dispute
    {
        return $order->dispute()->create([
            'buyer_user_id' => $buyer->id,
            'reason_category' => 'DAMAGED_GOODS',
            'description' => 'Barang rusak.',
            'evidence_photo_url' => '/storage/dispute-evidence/test.jpg',
            'status' => $status,
        ]);
    }

    private function addDeliveredOrders(PreOrder $order, int $count): void
    {
        for ($index = 0; $index < $count; $index++) {
            PreOrder::query()->create([
                'order_code' => 'TR-DISPUTE-EXTRA-'.$index,
                'harvest_listing_id' => $order->harvest_listing_id,
                'buyer_profile_id' => $order->buyer_profile_id,
                'quantity_kg' => '1.00',
                'total_farmer_amount' => '100.00',
                'total_hub_fee' => '10.00',
                'total_platform_fee' => '5.00',
                'grand_total' => '115.00',
                'status' => 'COMPLETED',
                'delivered_at' => now()->subHours(2),
            ]);
        }
    }
}
