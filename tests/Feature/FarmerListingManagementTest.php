<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Carbon;
use Illuminate\Support\Str;
use Tests\TestCase;

class FarmerListingManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_farmer_can_create_a_listing_and_read_it_from_the_dashboard(): void
    {
        [$farmer] = $this->createFarmer();

        $this->actingAs($farmer)
            ->post(route('farmer.listings.store'), [
                'commodity_name' => 'Cabai Merah Keriting',
                'estimated_harvest_date' => Carbon::today()->addDays(7)->toDateString(),
                'total_quantity_kg' => '100.00',
                'farmer_price_per_kg' => '5000',
            ])
            ->assertRedirect(route('farmer.dashboard'))
            ->assertSessionHas('success');

        $this->assertDatabaseHas('harvest_listings', [
            'commodity_name' => 'Cabai Merah Keriting',
            'total_quantity_kg' => 100,
            'remaining_stock_kg' => 100,
            'farmer_price_per_kg' => 5000,
            'hub_fee_per_kg' => 500,
            'platform_fee_per_kg' => 250,
            'b2b_price_per_kg' => 5750,
            'status' => 'ACTIVE',
        ]);

        $this->actingAs($farmer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('farmer.dashboard'))
            ->assertOk()
            ->assertJsonPath('component', 'Farmer/Dashboard')
            ->assertJsonPath('props.listings.0.commodity_name', 'Cabai Merah Keriting')
            ->assertJsonPath('props.stats.active_listings_count', 1);
    }

    public function test_farmer_can_edit_an_active_listing(): void
    {
        [$farmer, $profile, $hub] = $this->createFarmer();
        $listing = $this->createListing($profile, $hub);

        $this->actingAs($farmer)
            ->put(route('farmer.listings.update', $listing), [
                'commodity_name' => 'Cabai Merah Updated',
                'estimated_harvest_date' => Carbon::today()->addDays(10)->toDateString(),
                'total_quantity_kg' => '160.00',
                'farmer_price_per_kg' => '6000',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'commodity_name' => 'Cabai Merah Updated',
            'total_quantity_kg' => 160,
            'remaining_stock_kg' => 160,
            'farmer_price_per_kg' => 6000,
            'hub_fee_per_kg' => 600,
            'platform_fee_per_kg' => 300,
            'b2b_price_per_kg' => 6900,
        ]);
    }

    public function test_listing_cannot_be_shrunk_below_the_booked_quantity(): void
    {
        [$farmer, $profile, $hub] = $this->createFarmer();
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing($profile, $hub, [
            'total_quantity_kg' => 100,
            'remaining_stock_kg' => 70,
        ]);
        $this->createPreOrder($listing, $buyer, 30);

        $this->actingAs($farmer)
            ->put(route('farmer.listings.update', $listing), [
                'commodity_name' => 'Cabai Merah Keriting',
                'estimated_harvest_date' => Carbon::today()->addDays(7)->toDateString(),
                'total_quantity_kg' => '20.00',
                'farmer_price_per_kg' => '5000',
            ])
            ->assertRedirect()
            ->assertSessionHasErrors('total_quantity_kg');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'total_quantity_kg' => 100,
            'remaining_stock_kg' => 70,
        ]);
    }

    public function test_farmer_can_cancel_a_listing_without_active_orders(): void
    {
        [$farmer, $profile, $hub] = $this->createFarmer();
        $listing = $this->createListing($profile, $hub);

        $this->actingAs($farmer)
            ->post(route('farmer.listings.cancel', $listing))
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'status' => 'CANCELLED',
        ]);
    }

    public function test_listing_with_an_active_order_cannot_be_cancelled(): void
    {
        [$farmer, $profile, $hub] = $this->createFarmer();
        [$buyer] = $this->createBuyer();
        $listing = $this->createListing($profile, $hub);
        $this->createPreOrder($listing, $buyer, 30);

        $this->actingAs($farmer)
            ->post(route('farmer.listings.cancel', $listing))
            ->assertRedirect()
            ->assertSessionHas('error');

        $this->assertDatabaseHas('harvest_listings', [
            'id' => $listing->id,
            'status' => 'ACTIVE',
        ]);
    }

    public function test_another_farmer_cannot_edit_or_cancel_the_listing(): void
    {
        [, $profile, $hub] = $this->createFarmer();
        $listing = $this->createListing($profile, $hub);
        [$otherFarmer] = $this->createFarmer();

        $this->actingAs($otherFarmer)
            ->put(route('farmer.listings.update', $listing), [
                'commodity_name' => 'Cabai Merah Keriting',
                'estimated_harvest_date' => Carbon::today()->addDays(7)->toDateString(),
                'total_quantity_kg' => '100.00',
                'farmer_price_per_kg' => '5000',
            ])
            ->assertForbidden();

        $this->actingAs($otherFarmer)
            ->post(route('farmer.listings.cancel', $listing))
            ->assertForbidden();
    }

    /** @return array{User, FarmerProfile, GapoktanHub} */
    private function createFarmer(): array
    {
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Hub Listing Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Listing Test',
            'is_verified' => true,
        ]);
        $farmer = User::factory()->create(['role' => 'farmer']);
        $profile = FarmerProfile::query()->create([
            'user_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Petani Test',
        ]);

        return [$farmer, $profile, $hub];
    }

    /** @return array{User, BuyerProfile} */
    private function createBuyer(): array
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $profile = BuyerProfile::query()->create([
            'user_id' => $buyer->id,
            'business_name' => 'Kafe Test',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jalan Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Buyer Test',
            'pic_phone' => '081234567890',
        ]);

        return [$buyer, $profile];
    }

    /** @param array<string, mixed> $attributes */
    private function createListing(FarmerProfile $profile, GapoktanHub $hub, array $attributes = []): HarvestListing
    {
        return HarvestListing::query()->create(array_merge([
            'farmer_profile_id' => $profile->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Cabai Merah Keriting',
            'estimated_harvest_date' => Carbon::today()->addDays(7)->toDateString(),
            'total_quantity_kg' => 100,
            'remaining_stock_kg' => 100,
            'farmer_price_per_kg' => 5000,
            'hub_fee_per_kg' => 500,
            'platform_fee_per_kg' => 250,
            'b2b_price_per_kg' => 5750,
            'status' => 'ACTIVE',
        ], $attributes));
    }

    private function createPreOrder(HarvestListing $listing, User $buyer, float $quantity): PreOrder
    {
        return PreOrder::query()->create([
            'order_code' => 'TR-LISTING-TEST-'.Str::upper(Str::random(6)),
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyer->buyerProfile->id,
            'quantity_kg' => $quantity,
            'total_farmer_amount' => $quantity * 5000,
            'total_hub_fee' => $quantity * 500,
            'total_platform_fee' => $quantity * 250,
            'grand_total' => $quantity * 5750,
            'status' => 'PRE_ORDERED',
        ]);
    }
}
