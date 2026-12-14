<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\EscrowAndPayoutLedger;
use App\Models\PreOrder;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class XenditWebhookController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $webhookToken = config('services.xendit.webhook_token');

        abort_unless(
            is_string($webhookToken) && $webhookToken !== '',
            503,
            'Webhook authentication is unavailable.',
        );

        $providedToken = $request->header('x-callback-token');

        abort_unless(
            is_string($providedToken) && hash_equals($webhookToken, $providedToken),
            403,
        );

        $validated = $request->validate([
            'external_id' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'max:50'],
            'payment_id' => ['nullable', 'string', 'max:255'],
        ]);

        if ($validated['status'] !== 'PAID') {
            return response()->json(['message' => 'Callback ignored.']);
        }

        $processed = DB::transaction(function () use ($validated): bool {
            $preOrder = PreOrder::query()
                ->where('order_code', $validated['external_id'])
                ->lockForUpdate()
                ->firstOrFail();

            if ($preOrder->status !== 'PENDING_PAYMENT') {
                return false;
            }

            $preOrder->load([
                'harvestListing.farmerProfile',
                'harvestListing.gapoktanHub',
            ]);

            $platformAdmin = User::query()
                ->where('role', 'admin')
                ->orderBy('created_at')
                ->orderBy('id')
                ->firstOrFail();

            $allocations = [
                [
                    'recipient_type' => 'FARMER',
                    'recipient_user_id' => $preOrder->harvestListing->farmerProfile->user_id,
                    'amount' => $preOrder->total_farmer_amount,
                ],
                [
                    'recipient_type' => 'GAPOKTAN',
                    'recipient_user_id' => $preOrder->harvestListing->gapoktanHub->user_id,
                    'amount' => $preOrder->total_hub_fee,
                ],
                [
                    'recipient_type' => 'PLATFORM_FEE',
                    'recipient_user_id' => $platformAdmin->id,
                    'amount' => $preOrder->total_platform_fee,
                ],
            ];

            foreach ($allocations as $allocation) {
                EscrowAndPayoutLedger::query()->create([
                    'pre_order_id' => $preOrder->id,
                    ...$allocation,
                    'payout_status' => 'HELD_IN_ESCROW',
                ]);
            }

            $preOrder->update([
                'status' => 'PRE_ORDERED',
                'xendit_payment_id' => $validated['payment_id'] ?? null,
            ]);

            return true;
        });

        return response()->json([
            'message' => $processed ? 'Payment processed.' : 'Payment already processed.',
        ]);
    }
}
