<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use App\Services\XenditService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class BuyerPreOrderTest extends TestCase
{
    use RefreshDatabase;

    public function test_catalog_shows_active_listings_and_filters_by_commodity_and_text_search(): void
    {
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing('Tomat Servo');
        $this->createListing('Wortel Berastagi');
        $this->createListing('Tomat Hijau', ['status' => 'CANCELLED']);

        $response = $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('buyer.catalog', ['commodity' => 'Tomat', 'q' => 'Servo']));

        $response->assertOk()
            ->assertJsonPath('component', 'Buyer/Catalog')
            ->assertJsonPath('props.filters.commodity', 'Tomat')
            ->assertJsonPath('props.filters.q', 'Servo')
            ->assertJsonPath('props.listings.data.0.id', $listing->id)
            ->assertJsonCount(1, 'props.listings.data');
    }

    public function test_catalog_search_matches_farmer_and_hub_names(): void
    {
        [$buyer] = $this->createBuyer();
        [$listing, $farmerName, $hubName] = $this->createListingWithNames();

        $byFarmer = $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('buyer.catalog', ['q' => $farmerName]));
        $byFarmer->assertJsonPath('props.listings.data.0.id', $listing->id);

        $byHub = $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('buyer.catalog', ['q' => $hubName]));
        $byHub->assertJsonPath('props.listings.data.0.id', $listing->id);
    }

    public function test_invoice_only_enables_configured_payment_methods(): void
    {
        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
        Http::preventStrayRequests();
        Http::fake([
            'api.xendit.co/v2/invoices' => Http::response([
                'id' => 'inv_methods_test',
                'invoice_url' => 'https://checkout.xendit.co/web/inv_methods_test',
            ]),
        ]);

        app(XenditService::class)->createInvoice(
            'TR-PAYMENT-METHODS',
            1150,
            'buyer@example.com',
            'Test payment methods',
            'https://example.com/orders/123',
        );

        Http::assertSent(fn ($httpRequest): bool => $httpRequest->url() === 'https://api.xendit.co/v2/invoices'
            && $httpRequest['payment_methods'] === ['QRIS', 'DANA', 'GOPAY', 'SHOPEEPAY', 'CARDS']);
    }

    public function test_checkout_creates_invoice_and_reserves_all_remaining_stock(): void
    {
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing('Cabai Rawit');
        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
        Http::fake([
            'api.xendit.co/v2/invoices' => Http::response([
                'id' => 'inv_test_123',
                'invoice_url' => 'https://checkout.xendit.co/web/inv_test_123',
            ], 200),
        ]);

        $response = $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->post(route('buyer.pre-orders.store'), [
                'harvest_listing_id' => $listing->id,
                'quantity_kg' => '10.00',
            ]);

        $response->assertStatus(409)
            ->assertHeader('X-Inertia-Location', 'https://checkout.xendit.co/web/inv_test_123');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'remaining_stock_kg' => 0,
            'status' => 'FULLY_BOOKED',
        ]);
        $this->assertDatabaseHas('pre_orders', [
            'harvest_listing_id' => $listing->id,
            'quantity_kg' => '10.00',
            'total_farmer_amount' => '1000.00',
            'total_hub_fee' => '100.00',
            'total_platform_fee' => '50.00',
            'grand_total' => '1150.00',
            'status' => 'PENDING_PAYMENT',
            'xendit_invoice_id' => 'inv_test_123',
            'xendit_payment_url' => 'https://checkout.xendit.co/web/inv_test_123',
        ]);

        Http::assertSent(fn ($httpRequest): bool => $httpRequest->url() === 'https://api.xendit.co/v2/invoices'
            && $httpRequest['amount'] === 1150
            && $httpRequest['external_id'] === PreOrder::query()->firstOrFail()->order_code
            && $httpRequest['payer_email'] === $buyer->email);
    }

    public function test_checkout_keeps_listing_active_when_stock_remains(): void
    {
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing('Buncis');
        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
        Http::fake(['api.xendit.co/v2/invoices' => Http::response([
            'id' => 'inv_partial',
            'invoice_url' => 'https://checkout.xendit.co/web/inv_partial',
        ], 200)]);

        $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->post(route('buyer.pre-orders.store'), [
                'harvest_listing_id' => $listing->id,
                'quantity_kg' => '3.25',
            ])->assertStatus(409);

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'remaining_stock_kg' => '6.75',
            'status' => 'ACTIVE',
        ]);
    }

    public function test_checkout_rejects_insufficient_stock_without_requesting_invoice(): void
    {
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing('Kentang', ['total_quantity_kg' => 5, 'remaining_stock_kg' => 5]);
        Http::fake();

        $this->actingAs($buyer)->post(route('buyer.pre-orders.store'), [
            'harvest_listing_id' => $listing->id,
            'quantity_kg' => '5.01',
        ])->assertSessionHasErrors('quantity_kg');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'remaining_stock_kg' => '5.00',
            'status' => 'ACTIVE',
        ]);
        $this->assertDatabaseCount('pre_orders', 0);
        Http::assertNothingSent();
    }

    public function test_checkout_rolls_back_stock_when_invoice_creation_fails(): void
    {
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing('Labu Siam');
        config(['services.xendit.secret_key' => 'xnd_development_test_key']);
        Http::fake(['api.xendit.co/v2/invoices' => Http::response(['message' => 'error'], 500)]);

        $this->actingAs($buyer)->post(route('buyer.pre-orders.store'), [
            'harvest_listing_id' => $listing->id,
            'quantity_kg' => '4.00',
        ])->assertServerError();

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'remaining_stock_kg' => '10.00',
            'status' => 'ACTIVE',
        ]);
        $this->assertDatabaseCount('pre_orders', 0);
    }

    /** @return array{User, BuyerProfile} */
    private function createBuyer(): array
    {
        $user = User::factory()->create(['role' => 'buyer']);
        $buyer = BuyerProfile::query()->create([
            'user_id' => $user->id,
            'business_name' => 'Kafe Uji',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Test Buyer',
            'pic_phone' => '081234567890',
        ]);

        return [$user, $buyer];
    }

    /** @param array<string, mixed> $attributes */
    private function createListing(string $commodityName, array $attributes = []): HarvestListing
    {
        $farmerUser = User::factory()->create(['role' => 'farmer']);
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Hub Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Test',
            'is_verified' => true,
        ]);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Test Farmer',
        ]);

        return HarvestListing::query()->create(array_merge([
            'farmer_profile_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => $commodityName,
            'estimated_harvest_date' => Carbon::tomorrow()->toDateString(),
            'total_quantity_kg' => 10,
            'remaining_stock_kg' => 10,
            'farmer_price_per_kg' => 100,
            'hub_fee_per_kg' => 10,
            'platform_fee_per_kg' => 5,
            'b2b_price_per_kg' => 115,
            'status' => 'ACTIVE',
        ], $attributes));
    }

    /** @return array{HarvestListing, string, string} */
    private function createListingWithNames(): array
    {
        $listing = $this->createListing('Kacang Panjang');
        $farmerName = 'Petani Pencarian Khusus';
        $hubName = 'Hub Pencarian Khusus';
        $listing->farmerProfile->user->update(['name' => $farmerName]);
        $listing->gapoktanHub->update(['hub_name' => $hubName]);

        return [$listing, $farmerName, $hubName];
    }
}
