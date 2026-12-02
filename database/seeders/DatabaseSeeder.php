<?php

namespace Database\Seeders;

use App\Models\BuyerProfile;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $defaultPassword = env('DEFAULT_USER_PASSWORD', 'password');

        // 1. Admin
        $admin = User::updateOrCreate(
            ['email' => 'admin@tanirantai.id'],
            [
                'name' => 'Admin TaniRantai',
                'password' => $defaultPassword,
                'role' => 'admin',
                'phone_number' => '081100000001',
            ]
        );

        // 2. Gapoktan Hub
        $hubUser = User::updateOrCreate(
            ['email' => 'hub@tanirantai.id'],
            [
                'name' => 'Gapoktan Tani Makmur',
                'password' => $defaultPassword,
                'role' => 'gapoktan_admin',
                'phone_number' => '081200000002',
            ]
        );

        $hub = GapoktanHub::updateOrCreate(
            ['user_id' => $hubUser->id],
            [
                'hub_name' => 'Gapoktan Tani Makmur',
                'leader_name' => 'H. Sutrisno',
                'address_text' => 'Jl. Raya Lembang No. 45, Kab. Bandung Barat, Jawa Barat',
                'latitude' => -6.81170000,
                'longitude' => 107.61750000,
                'bank_code' => 'BRI',
                'bank_account_number' => '002301001234501',
                'bank_account_holder' => 'Gapoktan Tani Makmur',
                'is_verified' => true,
                'dispute_rate' => 0.00,
            ]
        );

        // 3. Farmer
        $farmerUser = User::updateOrCreate(
            ['email' => 'petani@tanirantai.id'],
            [
                'name' => 'Budi Santoso',
                'password' => $defaultPassword,
                'role' => 'farmer',
                'phone_number' => '081300000003',
            ]
        );

        $farmer = FarmerProfile::updateOrCreate(
            ['user_id' => $farmerUser->id],
            [
                'gapoktan_hub_id' => $hub->id,
                'land_area_m2' => 4500,
                'commodity_specialty' => 'Hortikultura Dataran Tinggi',
                'bank_code' => 'BCA',
                'bank_account_number' => '7770123456',
                'bank_account_holder' => 'Budi Santoso',
            ]
        );

        // 4. Buyer
        $buyerUser = User::updateOrCreate(
            ['email' => 'buyer@tanirantai.id'],
            [
                'name' => 'Kopi Nusantara',
                'password' => $defaultPassword,
                'role' => 'buyer',
                'phone_number' => '081400000004',
            ]
        );

        $buyer = BuyerProfile::updateOrCreate(
            ['user_id' => $buyerUser->id],
            [
                'business_name' => 'Kopi Nusantara',
                'business_type' => 'CAFE',
                'outlet_address' => 'Jl. Braga No. 88, Kota Bandung, Jawa Barat',
                'latitude' => -6.91750000,
                'longitude' => 107.60910000,
                'pic_name' => 'Rina Wijaya',
                'pic_phone' => '081400000004',
            ]
        );

        // 5. Harvest Listings (3 realistic commodities)
        $tomat = HarvestListing::updateOrCreate(
            [
                'farmer_profile_id' => $farmer->id,
                'commodity_name' => 'Tomat Servo',
            ],
            [
                'gapoktan_hub_id' => $hub->id,
                'estimated_harvest_date' => now()->addDays(10)->toDateString(),
                'total_quantity_kg' => 500.00,
                'remaining_stock_kg' => 350.00,
                'farmer_price_per_kg' => 8500.00,
                'hub_fee_per_kg' => 1000.00,
                'platform_fee_per_kg' => 500.00,
                'b2b_price_per_kg' => 10000.00,
                'status' => 'ACTIVE',
            ]
        );

        $cabai = HarvestListing::updateOrCreate(
            [
                'farmer_profile_id' => $farmer->id,
                'commodity_name' => 'Cabai Keriting',
            ],
            [
                'gapoktan_hub_id' => $hub->id,
                'estimated_harvest_date' => now()->addDays(14)->toDateString(),
                'total_quantity_kg' => 300.00,
                'remaining_stock_kg' => 250.00,
                'farmer_price_per_kg' => 32000.00,
                'hub_fee_per_kg' => 2000.00,
                'platform_fee_per_kg' => 1000.00,
                'b2b_price_per_kg' => 35000.00,
                'status' => 'ACTIVE',
            ]
        );

        HarvestListing::updateOrCreate(
            [
                'farmer_profile_id' => $farmer->id,
                'commodity_name' => 'Buncis Kenya',
            ],
            [
                'gapoktan_hub_id' => $hub->id,
                'estimated_harvest_date' => now()->addDays(7)->toDateString(),
                'total_quantity_kg' => 250.00,
                'remaining_stock_kg' => 250.00,
                'farmer_price_per_kg' => 14000.00,
                'hub_fee_per_kg' => 1200.00,
                'platform_fee_per_kg' => 800.00,
                'b2b_price_per_kg' => 16000.00,
                'status' => 'ACTIVE',
            ]
        );

        // 6. Sample PreOrders (2 records)
        $orderOne = PreOrder::updateOrCreate(
            ['order_code' => 'TR-20261202-0001'],
            [
                'harvest_listing_id' => $tomat->id,
                'buyer_profile_id' => $buyer->id,
                'quantity_kg' => 150.00,
                'total_farmer_amount' => 1275000.00,
                'total_hub_fee' => 150000.00,
                'total_platform_fee' => 75000.00,
                'grand_total' => 1500000.00,
                'status' => 'PRE_ORDERED',
                'xendit_invoice_id' => 'inv_sandbox_tr_0001',
                'xendit_payment_url' => 'https://checkout-staging.xendit.co/web/inv_sandbox_tr_0001',
            ]
        );

        $orderTwo = PreOrder::updateOrCreate(
            ['order_code' => 'TR-20261202-0002'],
            [
                'harvest_listing_id' => $cabai->id,
                'buyer_profile_id' => $buyer->id,
                'quantity_kg' => 50.00,
                'total_farmer_amount' => 1600000.00,
                'total_hub_fee' => 100000.00,
                'total_platform_fee' => 50000.00,
                'grand_total' => 1750000.00,
                'status' => 'PENDING_PAYMENT',
                'xendit_invoice_id' => 'inv_sandbox_tr_0002',
                'xendit_payment_url' => 'https://checkout-staging.xendit.co/web/inv_sandbox_tr_0002',
            ]
        );

        // Sample Escrow Ledger for paid orderOne
        EscrowAndPayoutLedger::updateOrCreate(
            [
                'pre_order_id' => $orderOne->id,
                'recipient_type' => 'FARMER',
            ],
            [
                'recipient_user_id' => $farmerUser->id,
                'amount' => 1275000.00,
                'payout_status' => 'HELD_IN_ESCROW',
            ]
        );

        EscrowAndPayoutLedger::updateOrCreate(
            [
                'pre_order_id' => $orderOne->id,
                'recipient_type' => 'GAPOKTAN',
            ],
            [
                'recipient_user_id' => $hubUser->id,
                'amount' => 150000.00,
                'payout_status' => 'HELD_IN_ESCROW',
            ]
        );

        EscrowAndPayoutLedger::updateOrCreate(
            [
                'pre_order_id' => $orderOne->id,
                'recipient_type' => 'PLATFORM_FEE',
            ],
            [
                'recipient_user_id' => $admin->id,
                'amount' => 75000.00,
                'payout_status' => 'HELD_IN_ESCROW',
            ]
        );
    }
}
