<?php

namespace Tests\Feature;

use App\Models\GapoktanHub;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminHubVerificationTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_toggle_hub_verification_and_read_the_state_from_inertia_props(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $hub = $this->createHub(false);

        $this->actingAs($admin)
            ->post(route('admin.hubs.toggle-verification', $hub))
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'is_verified' => true,
        ]);

        $this->actingAs($admin)
            ->withHeaders($this->inertiaHeaders())
            ->get(route('admin.hub-verification'))
            ->assertOk()
            ->assertJsonPath('component', 'Admin/HubVerification')
            ->assertJsonPath('props.hubs.0.id', $hub->id)
            ->assertJsonPath('props.hubs.0.is_verified', true);

        $this->actingAs($admin)
            ->post(route('admin.hubs.toggle-verification', $hub))
            ->assertRedirect()
            ->assertSessionHas('success');

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'is_verified' => false,
        ]);
    }

    public function test_non_admin_cannot_toggle_hub_verification(): void
    {
        $buyer = User::factory()->create(['role' => 'buyer']);
        $hub = $this->createHub(true);

        $this->actingAs($buyer)
            ->post(route('admin.hubs.toggle-verification', $hub))
            ->assertRedirect(route('buyer.catalog'));

        $this->assertDatabaseHas('gapoktan_hubs', [
            'id' => $hub->id,
            'is_verified' => true,
        ]);
    }

    private function createHub(bool $isVerified): GapoktanHub
    {
        $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);

        return GapoktanHub::query()->create([
            'user_id' => $hubUser->id,
            'hub_name' => 'Hub Verifikasi Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub Verifikasi Test',
            'is_verified' => $isVerified,
        ]);
    }
}
