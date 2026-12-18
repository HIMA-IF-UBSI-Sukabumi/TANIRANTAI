<?php

namespace App\Http\Controllers\Farmer;

use App\Http\Controllers\Controller;
use App\Models\EscrowAndPayoutLedger;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class FarmerPortalController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $user = $request->user();
        $profile = $user->farmerProfile()->with('gapoktanHub')->first();

        $listings = $profile
            ? HarvestListing::query()
                ->where('farmer_profile_id', $profile->id)
                ->orderBy('estimated_harvest_date')
                ->get()
                ->map(fn (HarvestListing $listing) => [
                    'id' => $listing->id,
                    'commodity_name' => $listing->commodity_name,
                    'estimated_harvest_date' => $listing->estimated_harvest_date->format('Y-m-d'),
                    'total_quantity_kg' => (float) $listing->total_quantity_kg,
                    'remaining_stock_kg' => (float) $listing->remaining_stock_kg,
                    'farmer_price_per_kg' => (float) $listing->farmer_price_per_kg,
                    'hub_fee_per_kg' => (float) $listing->hub_fee_per_kg,
                    'platform_fee_per_kg' => (float) $listing->platform_fee_per_kg,
                    'b2b_price_per_kg' => (float) $listing->b2b_price_per_kg,
                    'status' => $listing->status,
                ])
            : collect();

        $escrowHeldTotal = (float) EscrowAndPayoutLedger::query()
            ->where('recipient_user_id', $user->id)
            ->where('recipient_type', 'FARMER')
            ->whereIn('payout_status', ['HELD_IN_ESCROW', 'PROCESSING'])
            ->sum('amount');

        $completedPayoutTotal = (float) EscrowAndPayoutLedger::query()
            ->where('recipient_user_id', $user->id)
            ->where('recipient_type', 'FARMER')
            ->where('payout_status', 'COMPLETED')
            ->sum('amount');

        $payoutHistory = EscrowAndPayoutLedger::query()
            ->where('recipient_user_id', $user->id)
            ->where('recipient_type', 'FARMER')
            ->with('preOrder:id,order_code')
            ->latest()
            ->limit(10)
            ->get()
            ->map(fn (EscrowAndPayoutLedger $ledger) => [
                'id' => $ledger->id,
                'order_code' => $ledger->preOrder?->order_code ?? '-',
                'amount' => (float) $ledger->amount,
                'payout_status' => $ledger->payout_status,
                'date' => ($ledger->disbursed_at ?? $ledger->created_at)?->toIso8601String(),
            ])
            ->values();

        $activeListings = $listings->where('status', 'ACTIVE');

        return Inertia::render('Farmer/Dashboard', [
            'stats' => [
                'escrow_held_total' => $escrowHeldTotal,
                'completed_payout_total' => $completedPayoutTotal,
                'active_listings_count' => $activeListings->count(),
                'total_quota_kg' => (float) $activeListings->sum('total_quantity_kg'),
            ],
            'bankSummary' => $profile ? [
                'bank_code' => $profile->bank_code,
                'bank_account_number' => $profile->bank_account_number,
            ] : null,
            'hubName' => $profile?->gapoktanHub?->hub_name,
            'listings' => $listings->values(),
            'payoutHistory' => $payoutHistory,
        ]);
    }

    public function payouts(Request $request): Response
    {
        $farmerProfile = $request->user()->farmerProfile;
        $bankLabel = $farmerProfile
            ? $farmerProfile->bank_code.' •••• '.substr($farmerProfile->bank_account_number, -4)
            : '-';

        $payouts = EscrowAndPayoutLedger::query()
            ->where('recipient_user_id', $request->user()->getKey())
            ->where('recipient_type', 'FARMER')
            ->with(['preOrder:id,order_code,total_farmer_amount', 'preOrder.dispute'])
            ->latest()
            ->paginate(15)
            ->through(function (EscrowAndPayoutLedger $ledger) use ($bankLabel): array {
                $grossAmount = (float) ($ledger->preOrder?->total_farmer_amount ?? $ledger->amount);
                $netAmount = (float) $ledger->amount;
                $dispute = $ledger->preOrder?->dispute;

                return [
                    'id' => $ledger->id,
                    'order_code' => $ledger->preOrder?->order_code ?? '-',
                    'amount' => $netAmount,
                    'gross_amount' => $grossAmount,
                    'refund_deduction' => max(0, $grossAmount - $netAmount),
                    'dispute_reason' => $dispute?->reason_category,
                    'dispute_note' => $dispute?->admin_notes ?: $dispute?->description,
                    'payout_status' => $ledger->payout_status,
                    'bank_label' => $bankLabel,
                    'xendit_disbursement_id' => $ledger->xendit_disbursement_id,
                    'date' => ($ledger->disbursed_at ?? $ledger->created_at)?->toIso8601String(),
                ];
            });

        return Inertia::render('Farmer/PayoutHistory', [
            'payouts' => $payouts,
        ]);
    }

    public function createListing(Request $request): Response
    {
        $user = $request->user();
        $profile = $user->farmerProfile()->with('gapoktanHub')->first();

        return Inertia::render('Farmer/CreateListing', [
            'farmerProfile' => $profile ? [
                'id' => $profile->id,
                'gapoktan_hub_id' => $profile->gapoktan_hub_id,
                'hub_name' => $profile->gapoktanHub?->hub_name ?? 'Gapoktan Hub',
                'hub_verified' => (bool) $profile->gapoktanHub?->is_verified,
                'land_area_m2' => $profile->land_area_m2,
                'commodity_specialty' => $profile->commodity_specialty,
            ] : null,
        ]);
    }

    public function storeListing(Request $request): RedirectResponse
    {
        $user = $request->user();
        $profile = $user->farmerProfile;

        if (! $profile) {
            return redirect()
                ->route('farmer.payout-account')
                ->with('error', 'Lengkapi profil lahan dan rekening pencairan terlebih dahulu sebelum membuat jadwal panen.');
        }

        $validated = $request->validate([
            'commodity_name' => ['required', 'string', 'max:120'],
            'estimated_harvest_date' => ['required', 'date', 'after_or_equal:today'],
            'total_quantity_kg' => ['required', 'numeric', 'min:10', 'max:100000'],
            'farmer_price_per_kg' => ['required', 'numeric', 'min:500', 'max:10000000'],
        ]);

        $farmerPrice = round((float) $validated['farmer_price_per_kg'], 2);
        $hubFee = round($farmerPrice * 0.10, 2);
        $platformFee = round($farmerPrice * 0.05, 2);
        $b2bPrice = $farmerPrice + $hubFee + $platformFee;
        $quantity = round((float) $validated['total_quantity_kg'], 2);

        HarvestListing::create([
            'farmer_profile_id' => $profile->id,
            'gapoktan_hub_id' => $profile->gapoktan_hub_id,
            'commodity_name' => $validated['commodity_name'],
            'estimated_harvest_date' => $validated['estimated_harvest_date'],
            'total_quantity_kg' => $quantity,
            'remaining_stock_kg' => $quantity,
            'farmer_price_per_kg' => $farmerPrice,
            'hub_fee_per_kg' => $hubFee,
            'platform_fee_per_kg' => $platformFee,
            'b2b_price_per_kg' => $b2bPrice,
            'status' => 'ACTIVE',
        ]);

        return redirect()
            ->route('farmer.dashboard')
            ->with('success', 'Jadwal estimasi panen berhasil dipublikasikan ke katalog B2B.');
    }

    public function updateListing(Request $request, HarvestListing $listing): RedirectResponse
    {
        $profile = $request->user()->farmerProfile;

        if (! $profile || $listing->farmer_profile_id !== $profile->id) {
            abort(403);
        }

        if ($listing->status !== 'ACTIVE') {
            return back()->with('error', 'Hanya jadwal panen berstatus ACTIVE yang dapat diubah.');
        }

        $bookedQty = max(0.0, (float) $listing->total_quantity_kg - (float) $listing->remaining_stock_kg);

        $validated = $request->validate([
            'commodity_name' => ['required', 'string', 'max:120'],
            'estimated_harvest_date' => ['required', 'date'],
            'total_quantity_kg' => ['required', 'numeric', 'min:'.max(10, $bookedQty), 'max:100000'],
            'farmer_price_per_kg' => ['required', 'numeric', 'min:500', 'max:10000000'],
        ]);

        $newTotal = round((float) $validated['total_quantity_kg'], 2);
        $newRemaining = max(0.0, round($newTotal - $bookedQty, 2));
        $farmerPrice = round((float) $validated['farmer_price_per_kg'], 2);
        $hubFee = round($farmerPrice * 0.10, 2);
        $platformFee = round($farmerPrice * 0.05, 2);
        $b2bPrice = $farmerPrice + $hubFee + $platformFee;

        $listing->update([
            'commodity_name' => $validated['commodity_name'],
            'estimated_harvest_date' => $validated['estimated_harvest_date'],
            'total_quantity_kg' => $newTotal,
            'remaining_stock_kg' => $newRemaining,
            'farmer_price_per_kg' => $farmerPrice,
            'hub_fee_per_kg' => $hubFee,
            'platform_fee_per_kg' => $platformFee,
            'b2b_price_per_kg' => $b2bPrice,
            'status' => $newRemaining <= 0 ? 'FULLY_BOOKED' : 'ACTIVE',
        ]);

        return back()->with('success', 'Jadwal panen berhasil diperbarui.');
    }

    public function cancelListing(Request $request, HarvestListing $listing): RedirectResponse
    {
        $profile = $request->user()->farmerProfile;

        if (! $profile || $listing->farmer_profile_id !== $profile->id) {
            abort(403);
        }

        if (in_array($listing->status, ['COMPLETED', 'CANCELLED'], true)) {
            return back()->with('error', 'Jadwal panen ini sudah selesai atau dibatalkan.');
        }

        $hasActiveOrders = $listing->preOrders()
            ->whereNotIn('status', ['CANCELLED', 'COMPLETED'])
            ->exists();

        if ($hasActiveOrders) {
            return back()->with('error', 'Jadwal panen tidak dapat dibatalkan karena masih memiliki pre-order aktif.');
        }

        $listing->update(['status' => 'CANCELLED']);

        return back()->with('success', 'Jadwal panen berhasil dibatalkan.');
    }

    public function incomingOrders(Request $request): Response
    {
        $user = $request->user();
        $profile = $user->farmerProfile()->with('gapoktanHub')->first();

        $orders = $profile
            ? PreOrder::query()
                ->whereHas('harvestListing', fn ($q) => $q->where('farmer_profile_id', $profile->id))
                ->with([
                    'harvestListing',
                    'buyerProfile',
                    'escrowAndPayoutLedgers' => fn ($q) => $q->where('recipient_type', 'FARMER'),
                ])
                ->latest()
                ->get()
                ->map(function (PreOrder $order) {
                    $ledger = $order->escrowAndPayoutLedgers->first();

                    return [
                        'id' => $order->id,
                        'order_code' => $order->order_code,
                        'commodity_name' => $order->harvestListing?->commodity_name ?? '-',
                        'estimated_harvest_date' => $order->harvestListing?->estimated_harvest_date?->format('Y-m-d'),
                        'quantity_kg' => (float) $order->quantity_kg,
                        'farmer_price_per_kg' => (float) ($order->harvestListing?->farmer_price_per_kg ?? 0),
                        'total_farmer_amount' => (float) $order->total_farmer_amount,
                        'status' => $order->status,
                        'delivered_at' => $order->delivered_at?->toIso8601String(),
                        'completed_at' => $order->completed_at?->toIso8601String(),
                        'buyer_business_name' => $order->buyerProfile?->business_name ?? '-',
                        'buyer_business_type' => $order->buyerProfile?->business_type ?? '-',
                        'buyer_address' => $order->buyerProfile?->outlet_address ?? '-',
                        'payout_status' => $ledger?->payout_status ?? null,
                    ];
                })
            : collect();

        return Inertia::render('Farmer/IncomingOrders', [
            'hubName' => $profile?->gapoktanHub?->hub_name,
            'orders' => $orders->values(),
        ]);
    }

    public function markHarvested(Request $request, PreOrder $order): RedirectResponse
    {
        $profile = $request->user()->farmerProfile;

        if (! $profile || $order->harvestListing?->farmer_profile_id !== $profile->id) {
            abort(403);
        }

        if ($order->status !== 'PRE_ORDERED') {
            return back()->with('error', 'Hanya pesanan berstatus PRE_ORDERED yang dapat dikonfirmasi setor.');
        }

        $order->update(['status' => 'HARVESTED']);

        return back()->with('success', "Pesanan {$order->order_code} berhasil dikonfirmasi siap setor ke Hub Gapoktan.");
    }

    public function payoutAccount(Request $request): Response
    {
        $user = $request->user();
        $profile = $user->farmerProfile()->with('gapoktanHub')->first();
        $hubs = GapoktanHub::query()
            ->where('is_verified', true)
            ->orderBy('hub_name')
            ->get(['id', 'hub_name', 'address_text', 'latitude', 'longitude']);

        return Inertia::render('Farmer/PayoutAccount', [
            'farmerProfile' => $profile ? [
                'id' => $profile->id,
                'gapoktan_hub_id' => $profile->gapoktan_hub_id,
                'hub_name' => $profile->gapoktanHub?->hub_name ?? '-',
                'hub_address' => $profile->gapoktanHub?->address_text ?? '-',
                'hub_latitude' => $profile->gapoktanHub?->latitude,
                'hub_longitude' => $profile->gapoktanHub?->longitude,
                'land_area_m2' => $profile->land_area_m2,
                'commodity_specialty' => $profile->commodity_specialty,
                'bank_code' => $profile->bank_code,
                'bank_account_number' => $profile->bank_account_number,
                'bank_account_holder' => $profile->bank_account_holder,
                'updated_at' => $profile->updated_at?->toIso8601String(),
            ] : null,
            'hubs' => $hubs,
        ]);
    }

    public function updatePayoutAccount(Request $request): RedirectResponse
    {
        $user = $request->user();
        $profile = $user->farmerProfile;

        $rules = [
            'bank_code' => ['required', 'string', 'in:BCA,BRI,BNI,MANDIRI,BSI,CIMB'],
            'bank_account_number' => ['required', 'string', 'max:30'],
            'bank_account_holder' => ['required', 'string', 'max:100'],
            'land_area_m2' => ['required', 'integer', 'min:100', 'max:10000000'],
            'commodity_specialty' => ['required', 'string', 'max:255'],
        ];

        if (! $profile) {
            $rules['gapoktan_hub_id'] = ['required', 'uuid', 'exists:gapoktan_hubs,id'];
        }

        $validated = $request->validate($rules);

        if ($profile) {
            $profile->update([
                'bank_code' => $validated['bank_code'],
                'bank_account_number' => $validated['bank_account_number'],
                'bank_account_holder' => $validated['bank_account_holder'],
                'land_area_m2' => (int) $validated['land_area_m2'],
                'commodity_specialty' => $validated['commodity_specialty'],
            ]);
        } else {
            FarmerProfile::create([
                'user_id' => $user->id,
                'gapoktan_hub_id' => $validated['gapoktan_hub_id'],
                'bank_code' => $validated['bank_code'],
                'bank_account_number' => $validated['bank_account_number'],
                'bank_account_holder' => $validated['bank_account_holder'],
                'land_area_m2' => (int) $validated['land_area_m2'],
                'commodity_specialty' => $validated['commodity_specialty'],
            ]);
        }

        return back()->with('success', 'Rekening pencairan Xendit dan profil lahan berhasil disimpan.');
    }
}
