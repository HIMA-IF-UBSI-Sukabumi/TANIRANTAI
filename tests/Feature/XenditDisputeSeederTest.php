<?php

namespace Tests\Feature;

use App\Models\EscrowAndPayoutLedger;
use App\Models\PreOrder;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class XenditDisputeSeederTest extends TestCase
{
    use RefreshDatabase;

    public function test_database_seeder_creates_a_repeatable_xendit_dispute_fixture(): void
    {
        $this->seed(DatabaseSeeder::class);
        $this->seed(DatabaseSeeder::class);

        $order = PreOrder::query()
            ->where('order_code', 'TR-XENDIT-DISPUTE-TEST-001')
            ->firstOrFail();

        $this->assertDatabaseCount('pre_orders', 10);
        $this->assertDatabaseCount('disputes', 2);
        $this->assertDatabaseHas('pre_orders', [
            'id' => $order->id,
            'status' => 'DISPUTED',
            'xendit_payment_id' => 'pay_test_fixture_replace_before_refund',
        ]);
        $this->assertDatabaseHas('disputes', [
            'pre_order_id' => $order->id,
            'status' => 'PENDING_REVIEW',
            'xendit_refund_id' => null,
        ]);
        $this->assertSame(
            3,
            EscrowAndPayoutLedger::query()->where('pre_order_id', $order->id)->count(),
        );
    }
}
