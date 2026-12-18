<?php

namespace Database\Seeders;

use App\Models\BuyerProfile;
use App\Models\DeliveryProof;
use App\Models\Dispute;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\HubQcReport;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    private string $defaultPassword;

    public function run(): void
    {
        $this->defaultPassword = env('DEFAULT_USER_PASSWORD', 'password');

        $admin = $this->user('admin@tanirantai.id', 'Admin TaniRantai', 'admin', '081100000001');

        $hubs = $this->seedHubs();
        $farmers = $this->seedFarmers($hubs);
        $buyers = $this->seedBuyers();
        $listings = $this->seedListings($farmers);

        $this->seedOrders($admin, $hubs, $farmers, $buyers, $listings);
        $this->call(XenditDisputeSeeder::class);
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

    /**
     * 3 Mitra Hub Gapoktan:
     * - makmur : terverifikasi, dispute_rate rendah
     * - sari   : terverifikasi, dispute_rate mendekati ambang 5% (skenario auto-suspend)
     * - harapan: BELUM terverifikasi (skenario verifikasi hub oleh Admin)
     */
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
            'sari' => [
                'email' => 'hub2@tanirantai.id',
                'phone' => '081200000012',
                'hub_name' => 'Gapoktan Sari Tani Dieng',
                'leader_name' => 'Pak Slamet Riyadi',
                'address_text' => 'Jl. Dieng Km 3, Kab. Wonosobo, Jawa Tengah',
                'latitude' => -7.20040000,
                'longitude' => 109.90980000,
                'bank_code' => 'MANDIRI',
                'bank_account_number' => '1330012345678',
                'is_verified' => true,
                'dispute_rate' => 4.20,
            ],
            'harapan' => [
                'email' => 'hub3@tanirantai.id',
                'phone' => '081200000013',
                'hub_name' => 'Gapoktan Harapan Jaya',
                'leader_name' => 'Bu Wati Suryani',
                'address_text' => 'Jl. Pangalengan No. 12, Kab. Bandung, Jawa Barat',
                'latitude' => -7.18650000,
                'longitude' => 107.57120000,
                'bank_code' => 'BNI',
                'bank_account_number' => '0456789012',
                'is_verified' => false,
                'dispute_rate' => 0.00,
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
            'siti' => [
                'email' => 'petani2@tanirantai.id',
                'name' => 'Siti Aminah',
                'phone' => '081300000014',
                'hub' => 'makmur',
                'land_area_m2' => 3200,
                'specialty' => 'Sayuran Daun',
                'bank_code' => 'BRI',
                'bank_account_number' => '0023010987654',
            ],
            'asep' => [
                'email' => 'petani3@tanirantai.id',
                'name' => 'Asep Sunandar',
                'phone' => '081300000015',
                'hub' => 'sari',
                'land_area_m2' => 6000,
                'specialty' => 'Umbi & Sayuran Dieng',
                'bank_code' => 'MANDIRI',
                'bank_account_number' => '1330098765432',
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
            'sedap' => [
                'email' => 'buyer2@tanirantai.id',
                'name' => 'Resto Sedap Rasa',
                'phone' => '081400000016',
                'type' => 'RESTAURANT',
                'address' => 'Jl. Dago No. 150, Kota Bandung, Jawa Barat',
                'latitude' => -6.88520000,
                'longitude' => 107.61300000,
                'pic_name' => 'Hendra Gunawan',
            ],
            'berkah' => [
                'email' => 'buyer3@tanirantai.id',
                'name' => 'Katering Berkah Boga',
                'phone' => '081400000017',
                'type' => 'CATERING',
                'address' => 'Jl. Soekarno-Hatta No. 320, Kota Bandung, Jawa Barat',
                'latitude' => -6.94870000,
                'longitude' => 107.65430000,
                'pic_name' => 'Dewi Lestari',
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

    /**
     * 6 variasi HarvestListing.
     * Kubis Hijau sengaja FULLY_BOOKED (stok 0) untuk skenario checkout melebihi kuota.
     */
    private function seedListings(array $farmers): array
    {
        // key => [farmer, komoditas, hari ke panen, total kg, sisa kg, harga petani, fee hub, fee platform, status]
        $data = [
            'tomat' => ['budi', 'Tomat Servo', 10, 500, 350, 8500, 1000, 500, 'ACTIVE'],
            'cabai' => ['budi', 'Cabai Keriting', 14, 300, 250, 32000, 2000, 1000, 'ACTIVE'],
            'buncis' => ['budi', 'Buncis Kenya', 7, 250, 250, 14000, 1200, 800, 'ACTIVE'],
            'kentang' => ['asep', 'Kentang Dieng', 12, 1000, 600, 9000, 900, 600, 'ACTIVE'],
            'kubis' => ['siti', 'Kubis Hijau', 5, 400, 0, 4500, 600, 400, 'FULLY_BOOKED'],
            'wortel' => ['asep', 'Wortel Brastagi', 9, 600, 520, 7000, 800, 500, 'ACTIVE'],
        ];

        $result = [];
        foreach ($data as $key => [$farmerKey, $name, $days, $total, $remaining, $farmerPrice, $hubFee, $platformFee, $status]) {
            $farmer = $farmers[$farmerKey];

            $listing = HarvestListing::updateOrCreate(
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

            $result[$key] = [
                'model' => $listing,
                'farmer' => $farmerKey,
                'farmer_price' => $farmerPrice,
                'hub_fee' => $hubFee,
                'platform_fee' => $platformFee,
            ];
        }

        return $result;
    }

    /**
     * PreOrder untuk setiap status + 1 kasus DISPUTED lengkap
     * dengan HubQcReport, DeliveryProof, Dispute, dan Escrow Ledger.
     */
    private function seedOrders(User $admin, array $hubs, array $farmers, array $buyers, array $listings): void
    {
        PreOrder::query()
            ->where('order_code', 'TR-20261202-0002')
            ->where('status', 'PENDING_PAYMENT')
            ->where('xendit_payment_url', 'like', 'https://checkout-staging.xendit.co/%')
            ->delete();

        // [kode, listing, buyer, qty kg, status]
        $orders = [
            ['0001', 'tomat', 'kopi', 150, 'PRE_ORDERED'],
            ['0003', 'buncis', 'sedap', 60, 'HARVESTED'],
            ['0004', 'tomat', 'berkah', 100, 'QC_VERIFIED'],
            ['0005', 'kentang', 'sedap', 200, 'IN_TRANSIT'],   // Grade A (185 kg) < pesanan (200 kg)
            ['0006', 'wortel', 'berkah', 80, 'DELIVERED'],     // dikirim 3 jam lalu, masih dalam jendela 12 jam
            ['0007', 'kubis', 'kopi', 120, 'COMPLETED'],       // dana sudah cair
            ['0008', 'tomat', 'kopi', 60, 'DISPUTED'],         // dispute PENDING_REVIEW
            ['0009', 'cabai', 'sedap', 30, 'CANCELLED'],
        ];

        // [gross, grade A, grade B, reject]
        $qcData = [
            '0004' => [104, 94, 6, 4],
            '0005' => [210, 185, 20, 5],
            '0006' => [84, 76, 5, 3],
            '0007' => [126, 115, 7, 4],
            '0008' => [64, 50, 9, 5],
        ];

        $statusesWithQc = ['QC_VERIFIED', 'IN_TRANSIT', 'DELIVERED', 'DISPUTED', 'COMPLETED'];
        $statusesWithProof = ['DELIVERED', 'DISPUTED', 'COMPLETED'];
        $statusesWithoutLedger = ['PENDING_PAYMENT', 'CANCELLED'];

        foreach ($orders as [$suffix, $listingKey, $buyerKey, $qty, $status]) {
            $code = 'TR-20261202-'.$suffix;
            $listing = $listings[$listingKey];
            $farmer = $farmers[$listing['farmer']];
            $hub = $hubs[$farmer['hub']];
            $buyer = $buyers[$buyerKey];

            $farmerAmount = $listing['farmer_price'] * $qty;
            $hubFee = $listing['hub_fee'] * $qty;
            $platformFee = $listing['platform_fee'] * $qty;

            $deliveredAt = match ($status) {
                'DELIVERED' => now()->subHours(3),
                'DISPUTED' => now()->subHours(5),
                'COMPLETED' => now()->subHours(48),
                default => null,
            };
            $completedAt = $status === 'COMPLETED' ? now()->subHours(36) : null;
            $hasInvoice = $status !== 'CANCELLED';

            $order = PreOrder::updateOrCreate(
                ['order_code' => $code],
                [
                    'harvest_listing_id' => $listing['model']->id,
                    'buyer_profile_id' => $buyer['profile']->id,
                    'quantity_kg' => $qty,
                    'total_farmer_amount' => $farmerAmount,
                    'total_hub_fee' => $hubFee,
                    'total_platform_fee' => $platformFee,
                    'grand_total' => $farmerAmount + $hubFee + $platformFee,
                    'status' => $status,
                    'xendit_invoice_id' => $hasInvoice ? 'inv_sandbox_tr_'.$suffix : null,
                    'xendit_payment_id' => $hasInvoice ? 'pay_sandbox_tr_'.$suffix : null,
                    'xendit_payment_url' => $hasInvoice
                        ? 'https://checkout-staging.xendit.co/web/inv_sandbox_tr_'.$suffix
                        : null,
                    'delivered_at' => $deliveredAt,
                    'completed_at' => $completedAt,
                ]
            );

            // Hub QC Report
            if (in_array($status, $statusesWithQc, true)) {
                [$gross, $gradeA, $gradeB, $reject] = $qcData[$suffix];

                HubQcReport::updateOrCreate(
                    ['pre_order_id' => $order->id],
                    [
                        'inspector_user_id' => $hub['user']->id,
                        'gross_weight_kg' => $gross,
                        'grade_a_weight_kg' => $gradeA,
                        'grade_b_weight_kg' => $gradeB,
                        'reject_weight_kg' => $reject,
                        'qc_photo_url' => 'https://placehold.co/800x600?text=QC+'.$code,
                        'inspection_notes' => $gradeA < $qty
                            ? 'Grade A kurang dari jumlah pesanan, selisih ditutup Grade B.'
                            : 'Kualitas sesuai standar pesanan.',
                        'inspected_at' => now()->subHours(60),
                    ]
                );
            }

            // Delivery Proof
            if (in_array($status, $statusesWithProof, true)) {
                DeliveryProof::updateOrCreate(
                    ['pre_order_id' => $order->id],
                    [
                        'courier_name' => 'Kurir Hub '.$hub['hub']->hub_name,
                        'recipient_name' => $buyer['profile']->pic_name,
                        'pod_photo_url' => 'https://placehold.co/800x600?text=POD+'.$code,
                        'latitude' => $buyer['profile']->latitude,
                        'longitude' => $buyer['profile']->longitude,
                        'received_at' => $deliveredAt,
                    ]
                );
            }

            // Dispute
            if ($status === 'DISPUTED') {
                Dispute::updateOrCreate(
                    ['pre_order_id' => $order->id],
                    [
                        'buyer_user_id' => $buyer['user']->id,
                        'reason_category' => 'QUALITY_MISMATCH',
                        'description' => 'Sebagian tomat terlalu matang dan tidak sesuai Grade A yang dipesan.',
                        'evidence_photo_url' => 'https://placehold.co/800x600?text=DISPUTE+'.$code,
                        'status' => 'PENDING_REVIEW',
                        'refund_amount_buyer' => 0.00,
                        'admin_notes' => null,
                        'resolved_at' => null,
                    ]
                );
            }

            // Escrow & Payout Ledger
            if (in_array($status, $statusesWithoutLedger, true)) {
                continue;
            }

            $ledgers = [
                'FARMER' => [$farmer['user'], $farmerAmount],
                'GAPOKTAN' => [$hub['user'], $hubFee],
                'PLATFORM_FEE' => [$admin, $platformFee],
            ];

            foreach ($ledgers as $type => [$recipient, $amount]) {
                $completed = $status === 'COMPLETED';

                EscrowAndPayoutLedger::updateOrCreate(
                    ['pre_order_id' => $order->id, 'recipient_type' => $type],
                    [
                        'recipient_user_id' => $recipient->id,
                        'amount' => $amount,
                        'xendit_disbursement_id' => $completed
                            ? 'disb_sandbox_'.$suffix.'_'.strtolower($type)
                            : null,
                        'payout_status' => $completed ? 'COMPLETED' : 'HELD_IN_ESCROW',
                        'disbursed_at' => $completed ? $completedAt : null,
                    ]
                );
            }
        }
    }
}
