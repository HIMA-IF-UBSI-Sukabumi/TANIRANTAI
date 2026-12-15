<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        $this->withoutVite();
    }

    private function buyerPayload(array $overrides = []): array
    {
        return array_merge([
            'business_name' => 'Kopi Nusantara',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Braga No. 88, Bandung',
            'latitude' => '-6.91750000',
            'longitude' => '107.60910000',
            'pic_name' => 'Rina Wijaya',
            'pic_phone' => '081400000004',
        ], $overrides);
    }

    private function createHub(): GapoktanHub
    {
        $user = User::factory()->create(['role' => 'gapoktan_admin']);

        return GapoktanHub::query()->create([
            'user_id' => $user->id,
            'hub_name' => 'Hub Profil',
            'leader_name' => 'Test Leader',
            'address_text' => 'Alamat Lama',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Profil',
            'is_verified' => true,
        ]);
    }

    public function test_buyer_profile_page_receives_existing_profile(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        BuyerProfile::query()->create(['user_id' => $buyer->id] + $this->buyerPayload());

        $this->actingAs($buyer)
            ->get(route('buyer.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Buyer/BusinessProfile', false)
                ->where('profile.business_name', 'Kopi Nusantara')
                ->where('profile.business_type', 'CAFE')
            );
    }

    public function test_buyer_profile_page_works_without_profile(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->get(route('buyer.profile'))
            ->assertOk()
            ->assertInertia(fn ($page) => $page
                ->component('Buyer/BusinessProfile', false)
                ->where('profile', null)
            );
    }

    public function test_buyer_can_create_profile(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->put(route('buyer.profile.update'), $this->buyerPayload())
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('buyer_profiles', [
            'user_id' => $buyer->id,
            'business_name' => 'Kopi Nusantara',
            'business_type' => 'CAFE',
            'pic_phone' => '081400000004',
        ]);
    }

    public function test_buyer_can_update_existing_profile_without_duplicating(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        BuyerProfile::query()->create(['user_id' => $buyer->id] + $this->buyerPayload());

        $this->actingAs($buyer)
            ->put(route('buyer.profile.update'), $this->buyerPayload([
                'business_name' => 'Kopi Nusantara Cabang 2',
                'business_type' => 'RESTAURANT',
            ]))
            ->assertSessionHasNoErrors();

        $this->assertSame(1, BuyerProfile::query()->where('user_id', $buyer->id)->count());
        $this->assertDatabaseHas('buyer_profiles', [
            'user_id' => $buyer->id,
            'business_name' => 'Kopi Nusantara Cabang 2',
            'business_type' => 'RESTAURANT',
        ]);
    }

    public function test_buyer_profile_rejects_invalid_data(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->put(route('buyer.profile.update'), $this->buyerPayload([
                'business_type' => 'BOGUS',
                'latitude' => '100',
                'longitude' => '200',
                'pic_name' => '',
            ]))
            ->assertSessionHasErrors(['business_type', 'latitude', 'longitude', 'pic_name']);

        $this->assertDatabaseMissing('buyer_profiles', ['user_id' => $buyer->id]);
    }

    public function test_farmer_account_endpoint_updates_farmer_profile(): void
    {
        $hub = $this->createHub();
        $farmer = User::factory()->create(['role' => 'farmer']);
        FarmerProfile::query()->create([
            'user_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Budi Santoso',
        ]);

        $this->actingAs($farmer)
            ->put(route('farmer.account.update'), [
                'land_area_m2' => 2500,
                'commodity_specialty' => 'Cabai',
                'bank_code' => 'BRI',
                'bank_account_number' => '111222333',
                'bank_account_holder' => 'Budi S',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('farmer_profiles', [
            'user_id' => $farmer->id,
            'land_area_m2' => 2500,
            'commodity_specialty' => 'Cabai',
            'bank_code' => 'BRI',
            'bank_account_number' => '111222333',
            'bank_account_holder' => 'Budi S',
        ]);
    }

    public function test_farmer_account_rejects_invalid_bank_code(): void
    {
        $hub = $this->createHub();
        $farmer = User::factory()->create(['role' => 'farmer']);
        FarmerProfile::query()->create([
            'user_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Budi Santoso',
        ]);

        $this->actingAs($farmer)
            ->put(route('farmer.account.update'), [
                'land_area_m2' => 2500,
                'commodity_specialty' => 'Cabai',
                'bank_code' => 'XXX',
                'bank_account_number' => '111222333',
                'bank_account_holder' => 'Budi S',
            ])
            ->assertSessionHasErrors('bank_code');

        $this->assertDatabaseHas('farmer_profiles', [
            'user_id' => $farmer->id,
            'bank_code' => 'BCA',
        ]);
    }

    public function test_gapoktan_can_update_hub_profile(): void
    {
        $hub = $this->createHub();

        $this->actingAs($hub->user)
            ->put(route('gapoktan.profile.update'), [
                'address_text' => 'Jl. Raya Lembang No. 45',
                'bank_code' => 'MANDIRI',
                'bank_account_number' => '1330012345678',
                'bank_account_holder' => 'Gapoktan Tani Makmur',
            ])
            ->assertSessionHasNoErrors();

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'address_text' => 'Jl. Raya Lembang No. 45',
            'bank_code' => 'MANDIRI',
            'bank_account_number' => '1330012345678',
            'bank_account_holder' => 'Gapoktan Tani Makmur',
        ]);
    }

    public function test_gapoktan_profile_rejects_invalid_data(): void
    {
        $hub = $this->createHub();

        $this->actingAs($hub->user)
            ->put(route('gapoktan.profile.update'), [
                'address_text' => '',
                'bank_code' => 'XXX',
                'bank_account_number' => '1330012345678',
                'bank_account_holder' => 'Gapoktan Tani Makmur',
            ])
            ->assertSessionHasErrors(['address_text', 'bank_code']);

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'address_text' => 'Alamat Lama',
        ]);
    }

    public function test_gapoktan_without_hub_gets_error_message(): void
    {
        $user = User::factory()->create(['role' => 'gapoktan_admin']);

        $this->actingAs($user)
            ->put(route('gapoktan.profile.update'), [
                'address_text' => 'Jl. Raya Lembang No. 45',
                'bank_code' => 'BCA',
                'bank_account_number' => '123456789',
                'bank_account_holder' => 'Gapoktan',
            ])
            ->assertSessionHas('error');
    }

    public function test_profile_endpoints_reject_wrong_roles_and_guests(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($farmer)
            ->put(route('buyer.profile.update'), $this->buyerPayload())
            ->assertRedirect(route('farmer.dashboard'));

        $this->actingAs($buyer)
            ->put(route('gapoktan.profile.update'), [])
            ->assertRedirect(route('buyer.catalog'));

        $this->actingAs($buyer)
            ->put(route('farmer.account.update'), [])
            ->assertRedirect(route('buyer.catalog'));

        $this->assertDatabaseMissing('buyer_profiles', ['user_id' => $farmer->id]);

        auth()->logout();

        $this->put(route('buyer.profile.update'), $this->buyerPayload())
            ->assertRedirect(route('login'));
    }
}
