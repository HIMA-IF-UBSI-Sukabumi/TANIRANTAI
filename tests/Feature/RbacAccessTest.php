<?php

namespace Tests\Feature;

use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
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
                '/buyer/orders/1',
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
                '/gapoktan/deliveries/1',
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

    /** User tersimpan di database; petani dilengkapi FarmerProfile + hub. */
    private function createUser(string $role): User
    {
        $user = User::factory()->create(['role' => $role]);

        if ($role === 'farmer') {
            $hubUser = User::factory()->create(['role' => 'gapoktan_admin']);

            $hub = GapoktanHub::query()->create([
                'user_id' => $hubUser->id,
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

            FarmerProfile::query()->create([
                'user_id' => $user->id,
                'gapoktan_hub_id' => $hub->id,
                'land_area_m2' => 1000,
                'commodity_specialty' => 'Sayuran',
                'bank_code' => 'BCA',
                'bank_account_number' => '987654321',
                'bank_account_holder' => 'Test Farmer',
            ]);
        }

        return $user;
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
        $this->get($path)->assertRedirect(route('login'));
    }

    #[DataProvider('pathsOutsideBuyer')]
    public function test_buyer_is_redirected_away_from_other_role_areas(string $path): void
    {
        $this->actingAs($this->makeUser('buyer'))
            ->get($path)
            ->assertRedirect(route(self::HOME_ROUTE['buyer']));
    }

    #[DataProvider('crossRoleCases')]
    public function test_other_roles_cannot_access_foreign_areas(string $role, string $path): void
    {
        $this->actingAs($this->makeUser($role))
            ->get($path)
            ->assertRedirect(route(self::HOME_ROUTE[$role]));
    }

    #[DataProvider('ownAreaCases')]
    public function test_role_can_access_its_own_area(string $role, string $path): void
    {
        $this->actingAs($this->createUser($role))
            ->get($path)
            ->assertOk();
    }
}