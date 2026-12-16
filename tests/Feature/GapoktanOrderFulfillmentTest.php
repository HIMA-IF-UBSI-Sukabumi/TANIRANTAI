<?php

namespace Tests\Feature;

use App\Models\BuyerProfile;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class GapoktanOrderFulfillmentTest extends TestCase
{
    use RefreshDatabase;

    public function test_qc_rejects_grade_a_below_order_quantity(): void
    {
        [$gapoktan, $order] = $this->createGapoktanAndOrder();
        Storage::fake('public');

        $this->actingAs($gapoktan)->post(route('gapoktan.orders.qc', $order), [
            'grade_a_weight_kg' => '9.99',
            'qc_photo' => UploadedFile::fake()->create('scale.jpg', 100, 'image/jpeg'),
        ])->assertSessionHasErrors('grade_a_weight_kg');

        $this->assertDatabaseMissing('hub_qc_reports', ['pre_order_id' => $order->id]);
        $this->assertSame('PRE_ORDERED', $order->fresh()->status);
    }

    public function test_gapoktan_can_complete_qc_and_store_public_photo(): void
    {
        [$gapoktan, $order] = $this->createGapoktanAndOrder();
        Storage::fake('public');

        $this->actingAs($gapoktan)->post(route('gapoktan.orders.qc', $order), [
            'gross_weight_kg' => '12.50',
            'grade_a_weight_kg' => '10.00',
            'grade_b_weight_kg' => '1.50',
            'reject_weight_kg' => '1.00',
            'qc_photo' => UploadedFile::fake()->create('scale.jpg', 100, 'image/jpeg'),
            'inspection_notes' => 'Lulus inspeksi.',
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame('QC_VERIFIED', $order->status);
        $this->assertDatabaseHas('hub_qc_reports', [
            'pre_order_id' => $order->id,
            'inspector_user_id' => $gapoktan->id,
            'gross_weight_kg' => '12.50',
            'grade_a_weight_kg' => '10.00',
            'grade_b_weight_kg' => '1.50',
            'reject_weight_kg' => '1.00',
            'inspection_notes' => 'Lulus inspeksi.',
        ]);

        $report = $order->hubQcReport;
        $this->assertStringStartsWith('/storage/hub-qc/', $report->qc_photo_url);
        Storage::disk('public')->assertExists(substr($report->qc_photo_url, strlen('/storage/')));
    }

    public function test_gapoktan_can_mark_order_in_transit(): void
    {
        [$gapoktan, $order] = $this->createGapoktanAndOrder();
        Storage::fake('public');
        $this->completeQc($gapoktan, $order);

        $this->actingAs($gapoktan)
            ->post(route('gapoktan.orders.in-transit', $order))
            ->assertSessionHasNoErrors();

        $this->assertSame('IN_TRANSIT', $order->fresh()->status);
    }

    public function test_gapoktan_can_record_delivery_with_pod_gps_and_timestamp(): void
    {
        [$gapoktan, $order] = $this->createGapoktanAndOrder();
        Storage::fake('public');
        $this->completeQc($gapoktan, $order);
        $this->travelTo('2026-12-09 09:22:21');

        $this->actingAs($gapoktan)->post(route('gapoktan.orders.deliver', $order), [
            'courier_name' => 'Kurir Tanirantai',
            'recipient_name' => 'Penerima Buyer',
            'latitude' => '-6.90000012',
            'longitude' => '107.60000034',
            'pod_photo' => UploadedFile::fake()->create('pod.jpg', 100, 'image/jpeg'),
        ])->assertSessionHasNoErrors();

        $order->refresh();
        $this->assertSame('DELIVERED', $order->status);
        $this->assertSame('2026-12-09 09:22:21', $order->delivered_at->format('Y-m-d H:i:s'));
        $this->assertDatabaseHas('delivery_proofs', [
            'pre_order_id' => $order->id,
            'courier_name' => 'Kurir Tanirantai',
            'recipient_name' => 'Penerima Buyer',
            'latitude' => '-6.90000012',
            'longitude' => '107.60000034',
        ]);

        $proof = $order->deliveryProof;
        $this->assertStringStartsWith('/storage/delivery-pod/', $proof->pod_photo_url);
        Storage::disk('public')->assertExists(substr($proof->pod_photo_url, strlen('/storage/')));
    }

    private function completeQc(User $gapoktan, PreOrder $order): void
    {
        $this->actingAs($gapoktan)
            ->post(route('gapoktan.orders.qc', $order), [
                'gross_weight_kg' => '12.50',
                'grade_a_weight_kg' => '10.00',
                'grade_b_weight_kg' => '1.50',
                'reject_weight_kg' => '1.00',
                'qc_photo' => UploadedFile::fake()->create('scale.jpg', 100, 'image/jpeg'),
                'inspection_notes' => 'Lulus inspeksi.',
            ])
            ->assertSessionHasNoErrors();
    }

    /** @return array{User, PreOrder} */
    private function createGapoktanAndOrder(): array
    {
        $gapoktanUser = User::factory()->create(['role' => 'gapoktan_admin']);
        $hub = GapoktanHub::query()->create([
            'user_id' => $gapoktanUser->id,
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

        $farmerUser = User::factory()->create(['role' => 'farmer']);
        $farmer = FarmerProfile::query()->create([
            'user_id' => $farmerUser->id,
            'gapoktan_hub_id' => $hub->id,
            'land_area_m2' => 1000,
            'commodity_specialty' => 'Sayuran',
            'bank_code' => 'BCA',
            'bank_account_number' => '987654321',
            'bank_account_holder' => 'Test Farmer',
        ]);

        $listing = HarvestListing::query()->create([
            'farmer_profile_id' => $farmer->id,
            'gapoktan_hub_id' => $hub->id,
            'commodity_name' => 'Tomat',
            'estimated_harvest_date' => Carbon::tomorrow()->toDateString(),
            'total_quantity_kg' => 10,
            'remaining_stock_kg' => 10,
            'farmer_price_per_kg' => 100,
            'hub_fee_per_kg' => 10,
            'platform_fee_per_kg' => 5,
            'b2b_price_per_kg' => 115,
            'status' => 'ACTIVE',
        ]);

        $buyerUser = User::factory()->create(['role' => 'buyer']);
        $buyer = BuyerProfile::query()->create([
            'user_id' => $buyerUser->id,
            'business_name' => 'Kafe Uji',
            'business_type' => 'CAFE',
            'outlet_address' => 'Jl. Test No. 1',
            'latitude' => -6.9,
            'longitude' => 107.6,
            'pic_name' => 'Test Buyer',
            'pic_phone' => '081234567890',
        ]);

        $order = PreOrder::query()->create([
            'order_code' => 'TR-GAPOKTAN-TEST',
            'harvest_listing_id' => $listing->id,
            'buyer_profile_id' => $buyer->id,
            'quantity_kg' => '10.00',
            'total_farmer_amount' => '1000.00',
            'total_hub_fee' => '100.00',
            'total_platform_fee' => '50.00',
            'grand_total' => '1150.00',
            'status' => 'PRE_ORDERED',
        ]);

        return [$gapoktanUser, $order];
    }
}
