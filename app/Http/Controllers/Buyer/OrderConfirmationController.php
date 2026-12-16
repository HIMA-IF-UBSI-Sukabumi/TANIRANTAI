<?php

namespace App\Http\Controllers\Buyer;

use App\Http\Controllers\Controller;
use App\Models\PreOrder;
use App\Services\XenditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderConfirmationController extends Controller
{
    public function confirm(Request $request, PreOrder $order, XenditService $xenditService): RedirectResponse
    {
        abort_unless(
            $order->buyerProfile()->where('user_id', $request->user()->getKey())->exists(),
            404,
        );

        $order = DB::transaction(function () use ($order): PreOrder {
            $lockedOrder = PreOrder::query()
                ->whereKey($order->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                in_array($lockedOrder->status, ['DELIVERED', 'COMPLETED'], true),
                409,
                'Pesanan belum berstatus DELIVERED.',
            );

            if ($lockedOrder->status === 'DELIVERED') {
                $lockedOrder->update([
                    'status' => 'COMPLETED',
                    'completed_at' => now(),
                ]);
            }

            return $lockedOrder;
        });

        $xenditService->disburseToFarmerAndHub($order);

        return back()->with(
            'success',
            "Pesanan {$order->order_code} berhasil dikonfirmasi. Escrow sedang dicairkan ke Petani dan Hub.",
        );
    }
}
