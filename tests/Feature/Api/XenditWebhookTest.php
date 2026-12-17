<?php

namespace Tests\Feature\Api;

use App\Models\BuyerProfile;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Http;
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

    public function test_payment_session_completed_callback_creates_escrow_allocations(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'payment_session.completed',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T13:00:00Z',
                'data' => [
                    'payment_session_id' => 'ps-test-session',
                    'reference_id' => $preOrder->order_code,
                    'payment_id' => 'py-test-session-payment',
                    'status' => 'COMPLETED',
                    'amount' => 2300,
                    'currency' => 'IDR',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Payment processed.');

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PRE_ORDERED',
            'xendit_payment_id' => 'py-test-session-payment',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 3);
    }

    public function test_payment_capture_callback_uses_payment_reference_and_request_amount(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'payment.capture',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T13:00:00Z',
                'data' => [
                    'reference_id' => $preOrder->order_code,
                    'payment_id' => 'py-test-captured-payment',
                    'status' => 'SUCCEEDED',
                    'request_amount' => 2300,
                    'currency' => 'IDR',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Payment processed.');

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PRE_ORDERED',
            'xendit_payment_id' => 'py-test-captured-payment',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 3);
    }

    public function test_payment_capture_with_a_mismatched_amount_does_not_create_escrow(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'payment.capture',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T13:00:00Z',
                'data' => [
                    'reference_id' => $preOrder->order_code,
                    'payment_id' => 'py-test-wrong-amount',
                    'status' => 'SUCCEEDED',
                    'request_amount' => 2301,
                ],
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['data.request_amount']);

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PENDING_PAYMENT',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 0);
    }

    public function test_payment_authorization_event_is_acknowledged_without_changing_orders(): void
    {
        [$preOrder] = $this->createPreOrder();
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'payment.authorization',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T13:00:00Z',
                'data' => [
                    'reference_id' => $preOrder->order_code,
                    'payment_id' => 'py-test-authorized-payment',
                    'status' => 'AUTHORIZED',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Payment event acknowledged.');

        $this->assertDatabaseHas('pre_orders', [
            'id' => $preOrder->id,
            'status' => 'PENDING_PAYMENT',
        ]);
        $this->assertDatabaseCount('escrow_and_payout_ledgers', 0);
    }

    public function test_legacy_payout_notification_updates_ledger_and_ignores_duplicate_callbacks(): void
    {
        [$preOrder] = $this->createPaidPreOrder();
        $ledger = EscrowAndPayoutLedger::query()
            ->where('pre_order_id', $preOrder->id)
            ->where('recipient_type', 'FARMER')
            ->firstOrFail();
        $ledger->update([
            'xendit_disbursement_id' => 'disb_legacy_001',
            'payout_status' => 'PROCESSING',
        ]);
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);
        $payload = [
            'id' => 'disb_legacy_001',
            'external_id' => $preOrder->order_code.'-FARMER',
            'status' => 'COMPLETED',
        ];
        $this->travelTo('2026-12-17 13:00:00');

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Payout status updated.');
        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Payout notification already processed.');

        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'id' => $ledger->id,
            'payout_status' => 'COMPLETED',
            'disbursed_at' => '2026-12-17 13:00:00',
        ]);
    }

    public function test_v3_payout_failed_notification_updates_the_matching_ledger(): void
    {
        [$preOrder] = $this->createPaidPreOrder();
        $ledger = EscrowAndPayoutLedger::query()
            ->where('pre_order_id', $preOrder->id)
            ->where('recipient_type', 'GAPOKTAN')
            ->firstOrFail();
        $ledger->update([
            'xendit_disbursement_id' => 'po-test-payout-002',
            'payout_status' => 'PROCESSING',
        ]);
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'v3_payout.failed',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T06:00:00Z',
                'data' => [
                    'payout_id' => 'po-test-payout-002',
                    'status' => 'FAILED',
                    'reference_id' => $ledger->id,
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Payout status updated.');

        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'id' => $ledger->id,
            'payout_status' => 'FAILED',
            'disbursed_at' => null,
        ]);
    }

    public function test_v3_payout_succeeded_callback_matches_reference_and_saves_payout_id(): void
    {
        [$preOrder] = $this->createPaidPreOrder();
        $ledger = EscrowAndPayoutLedger::query()
            ->where('pre_order_id', $preOrder->id)
            ->where('recipient_type', 'FARMER')
            ->firstOrFail();
        $ledger->update(['payout_status' => 'PROCESSING']);
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'v3_payout.succeeded',
                'business_id' => 'xendit-business-test',
                'created' => '2026-12-17T13:00:00Z',
                'data' => [
                    'payout_id' => 'po-test-payout-succeeded',
                    'status' => 'SUCCEEDED',
                    'reference_id' => $ledger->id,
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Payout status updated.');

        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'id' => $ledger->id,
            'xendit_disbursement_id' => 'po-test-payout-succeeded',
            'payout_status' => 'COMPLETED',
        ]);
    }

    public function test_successful_refund_notification_updates_dispute_then_starts_remaining_payouts(): void
    {
        [$preOrder, $farmerUser, $hubUser] = $this->createPaidPreOrder();
        $preOrder->update(['status' => 'COMPLETED']);
        $dispute = $preOrder->dispute()->create([
            'buyer_user_id' => $preOrder->buyerProfile->user_id,
            'reason_category' => 'DAMAGED_GOODS',
            'description' => 'Barang rusak.',
            'evidence_photo_url' => '/storage/dispute-evidence/test.jpg',
            'status' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
            'xendit_refund_id' => 'refund_test_001',
            'xendit_refund_status' => 'PENDING',
            'resolved_at' => now(),
        ]);
        config([
            'services.xendit.webhook_token' => self::CALLBACK_TOKEN,
            'services.xendit.secret_key' => 'xnd_development_test_key',
        ]);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/disbursements' => Http::sequence()
                ->push(['id' => 'farmer_remaining_payout', 'status' => 'ACCEPTED'])
                ->push(['id' => 'hub_remaining_payout', 'status' => 'ACCEPTED']),
        ]);
        $payload = [
            'event' => 'refund.succeeded',
            'data' => [
                'refund_id' => 'refund_test_001',
                'reference_id' => $dispute->id,
                'status' => 'SUCCEEDED',
            ],
        ];

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Refund status updated.');
        $this->travelTo(now()->addMinutes(11));
        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), $payload)
            ->assertOk()
            ->assertJsonPath('message', 'Refund notification acknowledged.');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'xendit_refund_status' => 'SUCCEEDED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'recipient_user_id' => $farmerUser->id,
            'payout_status' => 'PROCESSING',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'recipient_user_id' => $hubUser->id,
            'payout_status' => 'PROCESSING',
        ]);
        Http::assertSentCount(2);
    }

    public function test_failed_refund_notification_keeps_escrow_held(): void
    {
        [$preOrder] = $this->createPaidPreOrder();
        $preOrder->update(['status' => 'COMPLETED']);
        $dispute = $preOrder->dispute()->create([
            'buyer_user_id' => $preOrder->buyerProfile->user_id,
            'reason_category' => 'DAMAGED_GOODS',
            'description' => 'Barang rusak.',
            'evidence_photo_url' => '/storage/dispute-evidence/test.jpg',
            'status' => 'RESOLVED_REFUND',
            'refund_amount_buyer' => '100.00',
            'xendit_refund_id' => 'refund_test_failed',
            'xendit_refund_status' => 'PENDING',
            'resolved_at' => now(),
        ]);
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);
        Http::preventStrayRequests();

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'event' => 'refund.failed',
                'data' => [
                    'refund_id' => 'refund_test_failed',
                    'reference_id' => $dispute->id,
                    'status' => 'FAILED',
                ],
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Refund status updated.');

        $this->assertDatabaseHas('disputes', [
            'id' => $dispute->id,
            'xendit_refund_status' => 'FAILED',
        ]);
        $this->assertDatabaseHas('escrow_and_payout_ledgers', [
            'pre_order_id' => $preOrder->id,
            'payout_status' => 'HELD_IN_ESCROW',
        ]);
        Http::assertNothingSent();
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

    /** @return array{PreOrder, User, User, User} */
    private function createPaidPreOrder(): array
    {
        $records = $this->createPreOrder();
        [$preOrder] = $records;
        config(['services.xendit.webhook_token' => self::CALLBACK_TOKEN]);

        $this->withHeader('x-callback-token', self::CALLBACK_TOKEN)
            ->postJson(route('webhooks.xendit'), [
                'external_id' => $preOrder->order_code,
                'status' => 'PAID',
                'payment_id' => 'pay_'.$preOrder->id,
            ])
            ->assertOk();

        return $records;
    }
}
