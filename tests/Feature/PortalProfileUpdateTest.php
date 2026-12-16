<?php

namespace Tests\Feature;

use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PortalProfileUpdateTest extends TestCase
{
    use RefreshDatabase;

    public function test_buyer_can_create_a_profile_from_empty_form_data(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);

        $this->actingAs($buyer)
            ->put(route('buyer.profile.update'), $this->buyerPayload())
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('buyer_profiles', [
            'user_id' => $buyer->id,
            'business_name' => 'Kafe Test',
            'business_type' => 'CAFE',
            'latitude' => '-6.91750000',
            'longitude' => '107.60910000',
            'pic_name' => 'Buyer Test',
            'pic_phone' => '081234567890',
        ]);

        $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('buyer.profile'))
            ->assertOk()
            ->assertJsonPath('component', 'Buyer/BusinessProfile')
            ->assertJsonPath('props.profile.business_name', 'Kafe Test')
            ->assertJsonPath('props.profile.latitude', '-6.91750000');
    }

    public function test_buyer_profile_validation_errors_are_shared_with_inertia(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $payload = $this->buyerPayload();
        $payload['latitude'] = 200;

        $this->actingAs($buyer)
            ->withHeaders($this->inertiaHeaders())
            ->put(route('buyer.profile.update'), $payload)
            ->assertSessionHasErrors('latitude');

        $this->assertDatabaseMissing('buyer_profiles', ['user_id' => $buyer->id]);
    }

    public function test_farmer_can_update_an_existing_payout_account(): void
    {
        [$farmer, $profile, $hub] = $this->createFarmer();

        $this->actingAs($farmer)
            ->put(route('farmer.payout-account.update'), [
                'bank_code' => 'BNI',
                'bank_account_number' => '1122334455',
                'bank_account_holder' => 'Petani Test Update',
                'land_area_m2' => 2500,
                'commodity_specialty' => 'Buah',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('farmer_profiles', [
            'id' => $profile->id,
            'gapoktan_hub_id' => $hub->id,
            'bank_code' => 'BNI',
            'bank_account_number' => '1122334455',
            'bank_account_holder' => 'Petani Test Update',
            'land_area_m2' => 2500,
            'commodity_specialty' => 'Buah',
        ]);

        $this->actingAs($farmer)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('farmer.payout-account'))
            ->assertOk()
            ->assertJsonPath('component', 'Farmer/PayoutAccount')
            ->assertJsonPath('props.farmerProfile.bank_code', 'BNI')
            ->assertJsonPath('props.farmerProfile.bank_account_holder', 'Petani Test Update');
    }

    public function test_farmer_without_a_profile_can_create_one_from_the_payout_form(): void
    {
        $farmer = User::factory()->create(['role' => 'farmer']);
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Hub Payout Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Payout Test',
            'is_verified' => true,
        ]);

        $this->actingAs($farmer)
            ->put(route('farmer.payout-account.update'), [
                'gapoktan_hub_id' => $hub->id,
                'bank_code' => 'BRI',
                'bank_account_number' => '9988776655',
                'bank_account_holder' => 'Petani Baru',
                'land_area_m2' => 1500,
                'commodity_specialty' => 'Palawija',
            ])
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('farmer_profiles', [
            'user_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'bank_code' => 'BRI',
            'bank_account_number' => '9988776655',
            'bank_account_holder' => 'Petani Baru',
            'land_area_m2' => 1500,
            'commodity_specialty' => 'Palawija',
        ]);
    }

    /** @return array<string, string> */
    private function buyerPayload(): array
    {
        return [
            'business_name' => 'Kafe Test',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jalan Test No. 1',
            'latitude' => '-6.9175',
            'longitude' => '107.6091',
            'pic_name' => 'Buyer Test',
            'pic_phone' => '081234567890',
        ];
    }

    /** @return array{User, FarmerProfile, GapoktanHub} */
    private function createFarmer(): array
    {
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Hub Profile Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Profile Test',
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
}
