<?php

namespace App\Http\Controllers\Buyer;

use App\Http\Controllers\Controller;
use App\Models\BuyerProfile;
use App\Models\PreOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class BuyerPortalController extends Controller
{
    public function orders(Request $request): Response
    {
        $buyer = BuyerProfile::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        $orders = $buyer
            ? PreOrder::query()
                ->where('buyer_profile_id', $buyer->id)
                ->whereNotIn('status', ['COMPLETED'])
                ->with(['harvestListing.gapoktanHub'])
                ->latest()
                ->get()
                ->map(fn (PreOrder $order) => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                    'hub_name' => $order->harvestListing?->gapoktanHub?->hub_name ?? '-',
                    'estimated_harvest_date' => $order->harvestListing?->estimated_harvest_date?->format('Y-m-d') ?? '',
                    'quantity_kg' => (float) $order->quantity_kg,
                    'grand_total' => (float) $order->grand_total,
                    'status' => $order->status,
                    'xendit_payment_url' => $order->xendit_payment_url,
                    'delivered_at' => $order->delivered_at?->toIso8601String(),
                ])
                ->values()
            : collect();

        return Inertia::render('Buyer/MyOrders', [
            'orders' => $orders,
        ]);
    }

    public function orderDetail(Request $request, PreOrder $order): Response
    {
        abort_unless(
            $order->buyerProfile()->where('user_id', $request->user()->getKey())->exists(),
            404,
        );

        $order->load([
            'harvestListing.farmerProfile.user',
            'harvestListing.gapoktanHub',
            'hubQcReport',
            'deliveryProof',
        ]);

        return Inertia::render('Buyer/OrderDetail', [
            'orderId' => $order->id,
            'order' => [
                'id' => $order->id,
                'order_code' => $order->order_code,
                'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                'hub_name' => $order->harvestListing?->gapoktanHub?->hub_name ?? '-',
                'farmer_name' => $order->harvestListing?->farmerProfile?->user?->name ?? '-',
                'quantity_kg' => (float) $order->quantity_kg,
                'total_farmer_amount' => (float) $order->total_farmer_amount,
                'total_hub_fee' => (float) $order->total_hub_fee,
                'total_platform_fee' => (float) $order->total_platform_fee,
                'grand_total' => (float) $order->grand_total,
                'status' => $order->status,
                'xendit_invoice_id' => $order->xendit_invoice_id,
                'xendit_payment_url' => $order->xendit_payment_url,
                'delivered_at' => $order->delivered_at?->toIso8601String(),
                'completed_at' => $order->completed_at?->toIso8601String(),
                'qc_report' => $order->hubQcReport ? [
                    'gross_weight_kg' => (float) $order->hubQcReport->gross_weight_kg,
                    'grade_a_weight_kg' => (float) $order->hubQcReport->grade_a_weight_kg,
                    'grade_b_weight_kg' => (float) $order->hubQcReport->grade_b_weight_kg,
                    'reject_weight_kg' => (float) $order->hubQcReport->reject_weight_kg,
                    'qc_photo_url' => $order->hubQcReport->qc_photo_url,
                    'inspection_notes' => $order->hubQcReport->inspection_notes,
                    'inspected_at' => $order->hubQcReport->inspected_at->toIso8601String(),
                ] : null,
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

    public function history(Request $request): Response
    {
        $buyer = BuyerProfile::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        $orders = $buyer
            ? PreOrder::query()
                ->where('buyer_profile_id', $buyer->id)
                ->where('status', 'COMPLETED')
                ->with(['harvestListing.gapoktanHub', 'dispute'])
                ->latest('completed_at')
                ->get()
                ->map(fn (PreOrder $order) => [
                    'id' => $order->id,
                    'order_code' => $order->order_code,
                    'xendit_invoice_id' => $order->xendit_invoice_id,
                    'xendit_payment_url' => $order->xendit_payment_url,
                    'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                    'hub_name' => $order->harvestListing?->gapoktanHub?->hub_name ?? '-',
                    'quantity_kg' => (float) $order->quantity_kg,
                    'total_farmer_amount' => (float) $order->total_farmer_amount,
                    'total_hub_fee' => (float) $order->total_hub_fee,
                    'total_platform_fee' => (float) $order->total_platform_fee,
                    'grand_total' => (float) $order->grand_total,
                    'completed_at' => ($order->completed_at ?? $order->updated_at)->toIso8601String(),
                    'dispute' => $order->dispute ? [
                        'status' => $order->dispute->status,
                        'refund_amount_buyer' => (float) $order->dispute->refund_amount_buyer,
                        'admin_notes' => $order->dispute->admin_notes,
                    ] : null,
                ])
                ->values()
            : collect();

        return Inertia::render('Buyer/OrderHistory', [
            'orders' => $orders,
        ]);
    }

    public function profile(Request $request): Response
    {
        $profile = BuyerProfile::query()
            ->where('user_id', $request->user()->getKey())
            ->first();

        return Inertia::render('Buyer/BusinessProfile', [
            'profile' => $profile ? [
                'id' => $profile->id,
                'business_name' => $profile->business_name,
                'business_type' => $profile->business_type,
                'outlet_address' => $profile->outlet_address,
                'latitude' => (string) $profile->latitude,
                'longitude' => (string) $profile->longitude,
                'pic_name' => $profile->pic_name,
                'pic_phone' => $profile->pic_phone,
            ] : null,
        ]);
    }

    public function updateProfile(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'business_name' => ['required', 'string', 'max:255'],
            'business_type' => ['required', 'in:CAFE,RESTAURANT,CATERING,HOTEL,RETAIL'],
            'outlet_address' => ['required', 'string', 'max:2000'],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'pic_name' => ['required', 'string', 'max:255'],
            'pic_phone' => ['required', 'string', 'max:30'],
        ]);

        BuyerProfile::query()->updateOrCreate(
            ['user_id' => $request->user()->getKey()],
            [
                'business_name' => $validated['business_name'],
                'business_type' => $validated['business_type'],
                'outlet_address' => $validated['outlet_address'],
                'latitude' => number_format((float) $validated['latitude'], 8, '.', ''),
                'longitude' => number_format((float) $validated['longitude'], 8, '.', ''),
                'pic_name' => $validated['pic_name'],
                'pic_phone' => $validated['pic_phone'],
            ],
        );

        return back()->with('success', 'Profil bisnis B2B dan koordinat GPS outlet berhasil disimpan.');
    }
}
