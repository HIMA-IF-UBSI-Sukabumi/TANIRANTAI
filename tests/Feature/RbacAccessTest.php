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
use PHPUnit\Framework\Attributes\DataProvider;
use Tests\TestCase;

class RbacAccessTest extends TestCase
{
    use RefreshDatabase;

    /** Route yang dilindungi, dikelompokkan per role. */
    private static function protectedPaths(): array
    {
        return [
            'admin' => [
                '/admin/disputes',
                '/admin/hub-verification',
                '/admin/escrow-ledger',
            ],
            'buyer' => [
                '/buyer/catalog',
                '/buyer/orders',
                '/buyer/orders/{order}',
                '/buyer/history',
                '/buyer/profile',
            ],
            'farmer' => [
                '/farmer/dashboard',
                '/farmer/listings/create',
                '/farmer/orders',
                '/farmer/payout-account',
            ],
            'gapoktan_admin' => [
                '/gapoktan/stock-incoming',
                '/gapoktan/qc-inspection',
                '/gapoktan/deliveries',
                '/gapoktan/deliveries/{order}',
                '/gapoktan/commission-report',
            ],
        ];
    }

    /** Nama route dashboard tujuan redirect untuk tiap role (lihat User::dashboardRouteName). */
    private const HOME_ROUTE = [
        'admin' => 'admin.disputes',
        'buyer' => 'buyer.catalog',
        'farmer' => 'farmer.dashboard',
        'gapoktan_admin' => 'gapoktan.stock-incoming',
    ];

    protected function setUp(): void
    {
        parent::setUp();

        // Halaman Inertia memakai @vite; tanpa ini test gagal bila aset belum di-build.
        $this->withoutVite();
    }

    private function makeUser(string $role): User
    {
        return User::factory()->make([
            'id' => (string) Str::uuid(),
            'role' => $role,
        ]);
    }

    /** User tersimpan di database; profil role terkait dibuat supaya halaman bisa dirender. */
    private function createUser(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);

        if ($role === 'farmer') {
            $this->createFarmerProfile($user, $this->createHub());
        }

        if ($role === 'gapoktan_admin') {
            $this->createHub($user);
        }

        return $user;
    }

    private function createHub(?User $owner = null): GapoktanHub
    {
        $owner ??= User::factory()->create(['role' => 'gapoktan_admin']);

        return GapoktanHub::query()->create([
            'user_id' => $owner->id,
            'hub_name' => 'Hub RBAC Test',
            'leader_name' => 'Test Leader',
            'address_text' => 'Desa Test',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'bank_code' => 'BCA',
            'bank_account_number' => '123456789',
            'bank_account_holder' => 'Hub RBAC Test',
            'is_verified' => true,
        ]);
    }

    private function createFarmerProfile(User $user, GapoktanHub $hub): FarmerProfile
    {
        return FarmerProfile::query()->create([
            'user_id' => $user->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Test Farmer',
        ]);
    }

    private function createBuyerProfile(User $user): BuyerProfile
    {
        return BuyerProfile::query()->create([
            'user_id' => $user->id,
            'business_name' => 'Kafe RBAC Test',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jalan Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Buyer Test',
            'pic_phone' => '081234567890',
        ]);
    }

    private function resolvePath(string $path, ?User $user = null): string
    {
        if (! str_contains($path, '{order}')) {
            return $path;
        }

        return str_replace('{order}', $this->createOrderFor($user)->id, $path);
    }

    private function createOrderFor(?User $user): PreOrder
    {
        $hub = $user?->role === 'gapoktan_admin'
            ? GapoktanHub::query()->where('user_id', $user->id)->first() ?? $this->createHub($user)
            : $this->createHub();
        $farmerProfile = $this->createFarmerProfile(User::factory()->create(['role' => 'farmer']), $hub);
        $buyer = $user?->role === 'buyer'
            ? $user
            : User::factory()->create(['role' => 'buyer']);
        $buyerProfile = BuyerProfile::query()->where('user_id', $buyer->id)->first()
            ?? $this->createBuyerProfile($buyer);
        $listing = HarvestListing::query()->create([
            'farmer_profile_id' => $farmerProfile->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Cabai Merah Keriting',
            'estimated_harvest_date' => Carbon::tomorrow()->toDateString(),
            'total_quantity_kg' => 100,
            'remaining_stock_kg' => 100,
            'farmer_price_per_kg' => 5000,
            'hub_fee_per_kg' => 500,
            'platform_fee_per_kg' => 250,
            'b2b_price_per_kg' => 5750,
            'status' => 'ACTIVE',
        ]);

        return PreOrder::query()->create([
            'order_code' => 'TR-RBAC-'.Str::upper(Str::random(8)),
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyerProfile->id,
            'quantity_kg' => 10,
            'total_farmer_amount' => 50000,
            'total_hub_fee' => 5000,
            'total_platform_fee' => 2500,
            'grand_total' => 57500,
            'status' => 'PRE_ORDERED',
        ]);
    }

    // Data providers

    /** Semua halaman yang dilindungi. */
    public static function allProtectedPaths(): array
    {
        $cases = [];

        foreach (self::protectedPaths() as $paths) {
            foreach ($paths as $path) {
                $cases[$path] = [$path];
            }
        }

        return $cases;
    }

    /** Halaman milik role lain selain buyer (dipakai oleh test buyer). */
    public static function pathsOutsideBuyer(): array
    {
        $cases = [];

        foreach (['admin', 'farmer', 'gapoktan_admin'] as $role) {
            foreach (self::protectedPaths()[$role] as $path) {
                $cases[$path] = [$path];
            }
        }

        return $cases;
    }

    /** Kombinasi role non-buyer yang mengakses halaman role lain. */
    public static function crossRoleCases(): array
    {
        $cases = [];

        foreach (['admin', 'farmer', 'gapoktan_admin'] as $role) {
            foreach (self::protectedPaths() as $owner => $paths) {
                if ($owner === $role) {
                    continue;
                }

                foreach ($paths as $path) {
                    $cases["$role -> $path"] = [$role, $path];
                }
            }
        }

        return $cases;
    }

    /** Role mengakses halaman miliknya sendiri. */
    public static function ownAreaCases(): array
    {
        $cases = [];

        foreach (self::protectedPaths() as $role => $paths) {
            foreach ($paths as $path) {
                $cases["$role -> $path"] = [$role, $path];
            }
        }

        return $cases;
    }

    // Tests

    #[DataProvider('allProtectedPaths')]
    public function test_guest_is_redirected_to_login(string $path): void
    {
        $this->get($this->resolvePath($path))->assertRedirect(route('login'));
    }

    #[DataProvider('pathsOutsideBuyer')]
    public function test_buyer_is_redirected_away_from_other_role_areas(string $path): void
    {
        $this->actingAs($this->makeUser('buyer'))
            ->get($this->resolvePath($path))
            ->assertRedirect(route(self::HOME_ROUTE['buyer']));
    }

    #[DataProvider('crossRoleCases')]
    public function test_other_roles_cannot_access_foreign_areas(string $role, string $path): void
    {
        $this->actingAs($this->makeUser($role))
            ->get($this->resolvePath($path))
            ->assertRedirect(route(self::HOME_ROUTE[$role]));
    }

    #[DataProvider('ownAreaCases')]
    public function test_role_can_access_its_own_area(string $role, string $path): void
    {
        $user = $this->createUser($role);

        $this->actingAs($user)
            ->get($this->resolvePath($path, $user))
            ->assertOk();
    }
}
