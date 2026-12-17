<?php

namespace App\Console\Commands;

use App\Models\PreOrder;
use App\Services\XenditService;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Throwable;

class ProcessAutoReleaseEscrow extends Command
{
    /**
     * The name and signature of the console command.
     */
    protected $signature = 'escrow:auto-release';

    /**
     * The console command description.
     */
    protected $description = 'Process 12-hour auto-release of delivered pre-order escrows.';

    /**
     * Execute the console command.
     */
    public function handle(XenditService $xenditService): int
    {
        $releasedOrders = 0;
        $failedOrders = 0;

        PreOrder::query()
            ->where(function ($query): void {
                $query->where(function ($deliveredQuery): void {
                    $deliveredQuery->where('status', 'DELIVERED')
                        ->whereNotNull('delivered_at')
                        ->where('delivered_at', '<=', now()->subHours(12));
                })->orWhere(function ($completedQuery): void {
                    $completedQuery->where('status', 'COMPLETED')
                        ->whereDoesntHave('dispute', function ($disputeQuery): void {
                            $disputeQuery->where('status', 'RESOLVED_REFUND')
                                ->where(function ($refundQuery): void {
                                    $refundQuery->whereNull('xendit_refund_status')
                                        ->orWhere('xendit_refund_status', '!=', 'SUCCEEDED');
                                });
                        })
                        ->whereHas('escrowAndPayoutLedgers', function ($ledgerQuery): void {
                            $ledgerQuery->whereIn('recipient_type', ['FARMER', 'GAPOKTAN'])
                                ->where('payout_status', '!=', 'COMPLETED');
                        });
                });
            })
            ->with(['escrowAndPayoutLedgers', 'harvestListing.farmerProfile', 'harvestListing.gapoktanHub'])
            ->chunkById(100, function ($orders) use ($xenditService, &$releasedOrders, &$failedOrders): void {
                foreach ($orders as $order) {
                    try {
                        DB::transaction(function () use ($order): void {
                            $lockedOrder = PreOrder::query()
                                ->whereKey($order->getKey())
                                ->lockForUpdate()
                                ->firstOrFail();

                            if ($lockedOrder->status === 'DELIVERED') {
                                $lockedOrder->update([
                                    'status' => 'COMPLETED',
                                    'completed_at' => now(),
                                ]);
                            }
                        });

                        $xenditService->disburseToFarmerAndHub($order);
                        $releasedOrders++;
                    } catch (Throwable $exception) {
                        $failedOrders++;
                        Log::error('Escrow auto-release failed.', [
                            'pre_order_id' => $order->id,
                            'exception' => $exception->getMessage(),
                        ]);
                    }
                }
            });

        $this->info("Escrow auto-release processed {$releasedOrders} order(s).");

        if ($failedOrders > 0) {
            $this->error("Escrow auto-release failed for {$failedOrders} order(s).");

            return self::FAILURE;
        }

        return self::SUCCESS;
    }
}
