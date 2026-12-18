<?php

namespace App\Http\Controllers\Gapoktan;

use App\Http\Controllers\Controller;
use App\Models\EscrowAndPayoutLedger;
use App\Models\GapoktanHub;
use App\Models\PreOrder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GapoktanPortalController extends Controller
{
    public function stockIncoming(Request $request): Response
    {
        $hub = GapoktanHub::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        $orders = $hub
            ? PreOrder::query()
                ->whereHas('harvestListing', fn ($q) => $q->where('gapoktan_hub_id', $hub->id))
                ->whereIn('status', ['PRE_ORDERED', 'HARVESTED', 'QC_VERIFIED'])
                ->with(['harvestListing.farmerProfile.user', 'buyerProfile'])
                ->latest()
                ->get()
                ->map(fn (PreOrder $order) => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'farmer_name' => $order->harvestListing?->farmerProfile?->user?->name ?? '-',
                    'farmer_region' => $order->harvestListing?->farmerProfile
                        ? number_format($order->harvestListing->farmerProfile->land_area_m2).' m² • '.$order->harvestListing->farmerProfile->commodity_specialty
                        : '-',
                    'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                    'quantity_kg' => (float) $order->quantity_kg,
                    'buyer_business_name' => $order->buyerProfile?->business_name ?? '-',
                    'buyer_city' => $order->buyerProfile?->outlet_address ?? '-',
                    'status' => $order->status,
                    'estimated_harvest_date' => $order->harvestListing?->estimated_harvest_date?->format('Y-m-d') ?? '',
                ])
                ->values()
            : collect();

        return Inertia::render('Gapoktan/StockIncoming', [
            'orders' => $orders,
        ]);
    }

    public function qcInspection(Request $request): Response
    {
        $hub = GapoktanHub::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        $pendingOrders = $hub
            ? PreOrder::query()
                ->whereHas('harvestListing', fn ($q) => $q->where('gapoktan_hub_id', $hub->id))
                ->whereIn('status', ['PRE_ORDERED', 'HARVESTED'])
                ->with(['harvestListing.farmerProfile.user', 'buyerProfile'])
                ->latest()
                ->get()
                ->map(fn (PreOrder $order) => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                    'quantity_kg' => (float) $order->quantity_kg,
                    'farmer_name' => $order->harvestListing?->farmerProfile?->user?->name ?? '-',
                    'buyer_business_name' => $order->buyerProfile?->business_name ?? '-',
                    'total_farmer_amount' => (float) $order->total_farmer_amount,
                ])
                ->values()
            : collect();

        $requestedOrderId = $request->string('order')->trim()->toString();
        $selectedOrder = $requestedOrderId !== ''
            ? $pendingOrders->firstWhere('id', $requestedOrderId)
            : $pendingOrders->first();

        return Inertia::render('Gapoktan/QcInspection', [
            'order' => $selectedOrder,
            'pendingOrders' => $pendingOrders,
        ]);
    }

    public function deliveries(Request $request): Response
    {
        $hub = GapoktanHub::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        $deliveries = $hub
            ? PreOrder::query()
                ->whereHas('harvestListing', fn ($q) => $q->where('gapoktan_hub_id', $hub->id))
                ->whereIn('status', ['QC_VERIFIED', 'IN_TRANSIT', 'DELIVERED'])
                ->with(['harvestListing', 'buyerProfile', 'deliveryProof'])
                ->latest()
                ->get()
                ->map(fn (PreOrder $order) => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                    'quantity_kg' => (float) $order->quantity_kg,
                    'buyer_business_name' => $order->buyerProfile?->business_name ?? '-',
                    'outlet_address' => $order->buyerProfile?->outlet_address ?? '-',
                    'status' => $order->status,
                    'courier_name' => $order->deliveryProof?->courier_name,
                ])
                ->values()
            : collect();

        return Inertia::render('Gapoktan/DeliveryManagement', [
            'deliveries' => $deliveries,
        ]);
    }

    public function deliveryDetail(Request $request, PreOrder $order): Response
    {
        $hub = GapoktanHub::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        abort_unless(
            $hub !== null && $order->harvestListing()->where('gapoktan_hub_id', $hub->id)->exists(),
            404,
        );

        $order->load(['harvestListing', 'buyerProfile', 'deliveryProof']);

        return Inertia::render('Gapoktan/DeliveryDetail', [
            'orderId' => $order->id,
            'order' => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                'quantity_kg' => (float) $order->quantity_kg,
                'buyer_business_name' => $order->buyerProfile?->business_name ?? '-',
                'outlet_address' => $order->buyerProfile?->outlet_address ?? '-',
                'pic_name' => $order->buyerProfile?->pic_name ?? '-',
                'status' => $order->status,
                'delivery_proof' => $order->deliveryProof ? [
                    'courier_name' => $order->deliveryProof->courier_name,
                    'recipient_name' => $order->deliveryProof->recipient_name,
                    'pod_photo_url' => $order->deliveryProof->pod_photo_url,
                    'latitude' => (string) $order->deliveryProof->latitude,
                    'longitude' => (string) $order->deliveryProof->longitude,
                    'received_at' => $order->deliveryProof->received_at->toIso8601String(),
                ] : null,
            ],
        ]);
    }

    public function commissionReport(Request $request): Response
    {
        $user = $request->user();
        $hub = GapoktanHub::query()
            ->where('user_id', $user->getKey())
            ->first();

        $ledgers = EscrowAndPayoutLedger::query()
            ->where('recipient_user_id', $user->getKey())
            ->where('recipient_type', 'GAPOKTAN')
            ->with(['preOrder.harvestListing', 'preOrder.dispute'])
            ->latest()
            ->get();

        $completedCommission = (float) $ledgers
            ->where('payout_status', 'COMPLETED')
            ->sum('amount');

        $heldCommission = (float) $ledgers
            ->whereIn('payout_status', ['HELD_IN_ESCROW', 'PROCESSING'])
            ->sum('amount');

        $payouts = $ledgers->map(function (EscrowAndPayoutLedger $ledger) use ($hub): array {
            $grossAmount = (float) ($ledger->preOrder?->total_hub_fee ?? $ledger->amount);
            $netAmount = (float) $ledger->amount;
            $dispute = $ledger->preOrder?->dispute;

            return [
                'id' => $ledger->id,
                'order_code' => $ledger->preOrder?->order_code ?? '-',
                'commodity_name' => $ledger->preOrder?->harvestListing?->commodity_name ?? '-',
                'quantity_kg' => (float) ($ledger->preOrder?->quantity_kg ?? 0),
                'amount' => $netAmount,
                'gross_amount' => $grossAmount,
                'refund_deduction' => max(0, $grossAmount - $netAmount),
                'dispute_reason' => $dispute?->reason_category,
                'dispute_note' => $dispute?->admin_notes ?: $dispute?->description,
                'payout_status' => $ledger->payout_status,
                'bank_label' => $hub
                    ? $hub->bank_code.' •••• '.substr($hub->bank_account_number, -4)
                    : '-',
                'xendit_disbursement_id' => $ledger->xendit_disbursement_id,
                'disbursed_at' => ($ledger->disbursed_at ?? $ledger->created_at)?->toIso8601String(),
            ];
        })->values();

        return Inertia::render('Gapoktan/CommissionReport', [
            'summary' => [
                'hub_name' => $hub?->hub_name ?? 'Gapoktan Hub',
                'completed_commission' => $completedCommission,
                'held_commission' => $heldCommission,
                'dispute_rate' => (float) ($hub?->dispute_rate ?? 0),
                'bank_code' => $hub?->bank_code ?? '-',
                'bank_account_number' => $hub?->bank_account_number ?? '-',
            ],
            'payouts' => $payouts,
        ]);
    }
}
