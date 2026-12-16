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
use Illuminate\Support\Carbon;
use Tests\TestCase;

class AdminHubTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    private function admin(): User
    {
        return User::factory()->create(['role' => 'admin']);
    }

    private function createHub(string $name, bool $verified): GapoktanHub
    {
        $user = User::factory()->create(['role' => 'gapoktan_admin']);

        return GapoktanHub::query()->create([
            'user_id' => $user->id,
            'hub_name' => $name,
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => $name,
            'is_verified' => $verified,
        ]);
    }

    private function createOrderWithLedgers(User $admin): PreOrder
    {
        $hub = $this->createHub('Hub Ledger', true);

        $farmerUser = User::factory()->create(['role' => 'farmer', 'name' => 'Petani Uji']);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BRI',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Petani Uji',
        ]);

        $listing = HarvestListing::query()->create([
            'farmer_profile_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Tomat',
            'estimated_harvest_date' => Carbon::tomorrow()->toDateString(),
            'total_quantity_kg' => 10,
            'remaining_stock_kg' => 10,
            'farmer_price_per_kg' => 100,
            'hub_fee_per_kg' => 10,
            'platform_fee_per_kg' => 5,
            'b2b_price_per_kg' => 115,
            'status' => 'ACTIVE',
        ]);

        $buyerUser = User::factory()->create(['role' => 'buyer']);
        $buyer = BuyerProfile::query()->create([
            'user_id' => $buyerUser->id,
            'business_name' => 'Kafe Uji',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Test Buyer',
            'pic_phone' => '081234567890',
        ]);

        $order = PreOrder::query()->create([
            'order_code' => 'TR-ADMIN-LEDGER',
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyer->id,
            'quantity_kg' => '10.00',
            'total_farmer_amount' => '1000.00',
            'total_hub_fee' => '100.00',
            'total_platform_fee' => '50.00',
            'grand_total' => '1150.00',
            'status' => 'PRE_ORDERED',
        ]);

        $rows = [
            ['FARMER', $farmerUser, '1000.00', 'HELD_IN_ESCROW'],
            ['GAPOKTAN', $hub->user, '100.00', 'HELD_IN_ESCROW'],
            ['PLATFORM_FEE', $admin, '50.00', 'COMPLETED'],
        ];

        foreach ($rows as [$type, $recipient, $amount, $status]) {
            EscrowAndPayoutLedger::query()->create([
                'pre_order_id' => $order->id,
                'recipient_type' => $type,
                'recipient_user_id' => $recipient->id,
                'amount' => $amount,
                'payout_status' => $status,
            ]);
        }

        return $order;
    }

    public function test_admin_sees_hub_list_with_unverified_hubs_first(): void
    {
        $this->createHub('Hub Terverifikasi', true);
        $this->createHub('Hub Menunggu', false);

        $this->actingAs($this->admin())
            ->get(route('admin.hubs.index'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/HubVerification', false)
                ->has('hubs', 2)
                ->where('hubs.0.hub_name', 'Hub Menunggu')
                ->where('hubs.0.is_verified', false)
                ->where('hubs.1.hub_name', 'Hub Terverifikasi')
                ->where('hubs.1.is_verified', true)
            );
    }

    public function test_hub_list_exposes_fields_used_by_frontend(): void
    {
        $this->createHub('Hub Menunggu', false);

        $this->actingAs($this->admin())
            ->get(route('admin.hub-verification'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('hubs.0', fn ($hub) => $hub
                    ->hasAll([
                        'id',
                        'hub_name',
                        'leader_name',
                        'address_text',
                        'latitude',
                        'longitude',
                        'bank_code',
                        'bank_account_number',
                        'bank_account_holder',
                        'farmer_count',
                        'dispute_rate',
                        'is_verified',
                    ])
                )
            );
    }

    public function test_admin_can_verify_hub_by_toggle(): void
    {
        $hub = $this->createHub('Hub Menunggu', false);

        $this->actingAs($this->admin())
            ->patch(route('admin.hubs.verify', $hub))
            ->assertSessionHasNoErrors();

        $this->assertTrue($hub->fresh()->is_verified);
    }

    public function test_admin_can_set_verification_explicitly(): void
    {
        $hub = $this->createHub('Hub Terverifikasi', true);

        $this->actingAs($this->admin())
            ->patch(route('admin.hubs.verify', $hub), ['is_verified' => false])
            ->assertSessionHasNoErrors();

        $this->assertFalse($hub->fresh()->is_verified);
    }

    public function test_verify_rejects_invalid_value(): void
    {
        $hub = $this->createHub('Hub Menunggu', false);

        $this->actingAs($this->admin())
            ->patch(route('admin.hubs.verify', $hub), ['is_verified' => 'bukan-boolean'])
            ->assertSessionHasErrors('is_verified');

        $this->assertFalse($hub->fresh()->is_verified);
    }

    public function test_non_admin_cannot_verify_hub(): void
    {
        $hub = $this->createHub('Hub Menunggu', false);
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->patch(route('admin.hubs.verify', $hub))
            ->assertRedirect(route('buyer.catalog'));

        $this->assertFalse($hub->fresh()->is_verified);
    }

    public function test_guest_cannot_verify_hub(): void
    {
        $hub = $this->createHub('Hub Menunggu', false);

        $this->patch(route('admin.hubs.verify', $hub))
            ->assertRedirect(route('login'));

        $this->assertFalse($hub->fresh()->is_verified);
    }

    public function test_admin_sees_escrow_ledger_with_order_and_recipient(): void
    {
        $admin = $this->admin();
        $this->createOrderWithLedgers($admin);

        $this->actingAs($admin)
            ->get(route('admin.escrow-ledger'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Admin/EscrowLedger', false)
                ->has('ledgers', 3)
                ->where('filters.payout_status', null)
            );
    }

    public function test_escrow_ledger_exposes_fields_used_by_frontend(): void
    {
        $admin = $this->admin();
        $this->createOrderWithLedgers($admin);

        $this->actingAs($admin)
            ->get(route('admin.escrow-ledger', ['payout_status' => 'HELD_IN_ESCROW']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('ledgers', 2)
                ->has('ledgers.0', fn ($ledger) => $ledger
                    ->hasAll([
                        'id',
                        'order_code',
                        'recipient_type',
                        'recipient_name',
                        'bank_label',
                        'amount',
                        'xendit_disbursement_id',
                        'payout_status',
                        'disbursed_at',
                        'created_at',
                    ])
                    ->where('order_code', 'TR-ADMIN-LEDGER')
                    ->where('payout_status', 'HELD_IN_ESCROW')
                )
            );
    }

    public function test_escrow_ledger_can_be_filtered_by_payout_status(): void
    {
        $admin = $this->admin();
        $this->createOrderWithLedgers($admin);

        $this->actingAs($admin)
            ->get(route('admin.escrow-ledger', ['payout_status' => 'COMPLETED']))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->has('ledgers', 1)
                ->where('filters.payout_status', 'COMPLETED')
                ->where('ledgers.0.recipient_type', 'PLATFORM_FEE')
                ->where('ledgers.0.recipient_name', 'Platform TaniRantai')
                ->where('ledgers.0.order_code', 'TR-ADMIN-LEDGER')
            );
    }

    public function test_escrow_ledger_shows_recipient_bank_label(): void
    {
        $admin = $this->admin();
        $this->createOrderWithLedgers($admin);

        $this->actingAs($admin)
            ->get(route('admin.escrow-ledger'))
            ->assertInertia(fn ($page) => $page
                ->where('ledgers', fn ($ledgers) => collect($ledgers)->contains(
                    fn ($row) => $row['recipient_type'] === 'FARMER'
                        && $row['recipient_name'] === 'Petani Uji'
                        && $row['bank_label'] === 'BRI • 987654321'
                ))
            );
    }

    public function test_escrow_ledger_rejects_unknown_payout_status(): void
    {
        $this->actingAs($this->admin())
            ->get(route('admin.escrow-ledger', ['payout_status' => 'BOGUS']))
            ->assertSessionHasErrors('payout_status');
    }

    public function test_non_admin_cannot_open_escrow_ledger(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);

        $this->actingAs($farmer)
            ->get(route('admin.escrow-ledger'))
            ->assertRedirect(route('farmer.dashboard'));
    }
}
