<?php

namespace Database\Seeders;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    private string $defaultPassword;

    public function run(): void
    {
        $this->defaultPassword = env('DEFAULT_USER_PASSWORD', 'password');

        $this->removeLegacyDemoTransactions();
        $this->user('admin@tanirantai.id', 'Admin TaniRantai', 'admin', '081100000001');

        $hubs = $this->seedHubs();
        $farmers = $this->seedFarmers($hubs);
        $buyers = $this->seedBuyers();
        $this->seedListings($farmers);
    }

    private function removeLegacyDemoTransactions(): void
    {
        PreOrder::query()
            ->where('order_code', 'like', 'TR-20261202-%')
            ->orWhere('order_code', 'TR-XENDIT-DISPUTE-TEST-001')
            ->delete();
    }

    private function user(string $email, string $name, string $role, string $phone): User
    {
        return User::updateOrCreate(
            ['email' => $email],
            [
                'name' => $name,
                'password' => $this->defaultPassword,
                'role' => $role,
                'phone_number' => $phone,
            ]
        );
    }

    private function seedHubs(): array
    {
        $data = [
            'makmur' => [
                'email' => 'hub@tanirantai.id',
                'phone' => '081200000002',
                'hub_name' => 'Gapoktan Tani Makmur',
                'leader_name' => 'H. Sutrisno',
                'address_text' => 'Jl. Raya Lembang No. 45, Kab. Bandung Barat, Jawa Barat',
                'latitude' => -6.81170000,
                'longitude' => 107.61750000,
                'bank_code' => 'BRI',
                'bank_account_number' => '002301001234501',
                'is_verified' => true,
                'dispute_rate' => 2.50,
            ],
        ];

        $result = [];
        foreach ($data as $key => $row) {
            $user = $this->user($row['email'], $row['hub_name'], 'gapoktan_admin', $row['phone']);

            $hub = GapoktanHub::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'hub_name' => $row['hub_name'],
                    'leader_name' => $row['leader_name'],
                    'address_text' => $row['address_text'],
                    'latitude' => $row['latitude'],
                    'longitude' => $row['longitude'],
                    'bank_code' => $row['bank_code'],
                    'bank_account_number' => $row['bank_account_number'],
                    'bank_account_holder' => $row['hub_name'],
                    'is_verified' => $row['is_verified'],
                    'dispute_rate' => $row['dispute_rate'],
                ]
            );

            $result[$key] = ['user' => $user, 'hub' => $hub];
        }

        return $result;
    }

    private function seedFarmers(array $hubs): array
    {
        $data = [
            'budi' => [
                'email' => 'petani@tanirantai.id',
                'name' => 'Budi Santoso',
                'phone' => '081300000003',
                'hub' => 'makmur',
                'land_area_m2' => 4500,
                'specialty' => 'Hortikultura Dataran Tinggi',
                'bank_code' => 'BCA',
                'bank_account_number' => '7770123456',
            ],
        ];

        $result = [];
        foreach ($data as $key => $row) {
            $user = $this->user($row['email'], $row['name'], 'farmer', $row['phone']);

            $profile = FarmerProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'gapoktan_hub_id' => $hubs[$row['hub']]['hub']->id,
                    'land_area_m2' => $row['land_area_m2'],
                    'commodity_specialty' => $row['specialty'],
                    'bank_code' => $row['bank_code'],
                    'bank_account_number' => $row['bank_account_number'],
                    'bank_account_holder' => $row['name'],
                ]
            );

            $result[$key] = ['user' => $user, 'profile' => $profile, 'hub' => $row['hub']];
        }

        return $result;
    }

    private function seedBuyers(): array
    {
        $data = [
            'kopi' => [
                'email' => 'buyer@tanirantai.id',
                'name' => 'Kopi Nusantara',
                'phone' => '081400000004',
                'type' => 'CAFE',
                'address' => 'Jl. Braga No. 88, Kota Bandung, Jawa Barat',
                'latitude' => -6.91750000,
                'longitude' => 107.60910000,
                'pic_name' => 'Rina Wijaya',
            ],
        ];

        $result = [];
        foreach ($data as $key => $row) {
            $user = $this->user($row['email'], $row['name'], 'buyer', $row['phone']);

            $profile = BuyerProfile::updateOrCreate(
                ['user_id' => $user->id],
                [
                    'business_name' => $row['name'],
                    'business_type' => $row['type'],
                    'outlet_address' => $row['address'],
                    'latitude' => $row['latitude'],
                    'longitude' => $row['longitude'],
                    'pic_name' => $row['pic_name'],
                    'pic_phone' => $row['phone'],
                ]
            );

            $result[$key] = ['user' => $user, 'profile' => $profile];
        }

        return $result;
    }

    private function seedListings(array $farmers): void
    {
        $data = [
            'tomat' => ['budi', 'Tomat Servo', 10, 500, 350, 8500, 1000, 500, 'ACTIVE'],
            'cabai' => ['budi', 'Cabai Keriting', 14, 300, 250, 32000, 2000, 1000, 'ACTIVE'],
            'buncis' => ['budi', 'Buncis Kenya', 7, 250, 250, 14000, 1200, 800, 'ACTIVE'],
        ];

        foreach ($data as [$farmerKey, $name, $days, $total, $remaining, $farmerPrice, $hubFee, $platformFee, $status]) {
            $farmer = $farmers[$farmerKey];

            HarvestListing::updateOrCreate(
                [
                    'farmer_profile_id' => $farmer['profile']->id,
                    'commodity_name' => $name,
                ],
                [
                    'gapoktan_hub_id' => $farmer['profile']->gapoktan_hub_id,
                    'estimated_harvest_date' => now()->addDays($days)->toDateString(),
                    'total_quantity_kg' => $total,
                    'remaining_stock_kg' => $remaining,
                    'farmer_price_per_kg' => $farmerPrice,
                    'hub_fee_per_kg' => $hubFee,
                    'platform_fee_per_kg' => $platformFee,
                    'b2b_price_per_kg' => $farmerPrice + $hubFee + $platformFee,
                    'status' => $status,
                ]
            );
        }
    }
}
