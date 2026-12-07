<?php

namespace App\Http\Controllers\Farmer;

use App\Http\Controllers\Controller;
use App\Models\FarmerProfile;
use App\Models\GapoktanHub;
use App\Models\HarvestListing;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class HarvestListingController extends Controller
{
    public function dashboard(Request $request): Response
    {
        $farmer = $this->farmerProfile($request);

        return Inertia::render('Farmer/Dashboard', [
            'listings' => $farmer->harvestListings()->with('gapoktanHub')->latest()->get(),
            'verifiedHubs' => GapoktanHub::query()->where('is_verified', true)->orderBy('hub_name')->get(),
        ]);
    }

    public function create(Request $request): Response
    {
        $farmer = $this->farmerProfile($request);

        return Inertia::render('Farmer/CreateListing', [
            'listings' => $farmer->harvestListings()->with('gapoktanHub')->latest()->get(),
            'verifiedHubs' => GapoktanHub::query()->where('is_verified', true)->orderBy('hub_name')->get(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $farmer = $this->farmerProfile($request);
        $validated = $request->validate($this->listingRules());

        $farmer->harvestListings()->create([
            ...$validated,
            ...$this->splitPricing((float) $validated['farmer_price_per_kg']),
            'remaining_stock_kg' => $validated['total_quantity_kg'],
            'status' => 'ACTIVE',
        ]);

        return redirect()->route('farmer.dashboard')->with('success', 'Jadwal panen berhasil dibuat.');
    }

    public function update(Request $request, string $listing): RedirectResponse
    {
        $farmer = $this->farmerProfile($request);
        $validated = $request->validate($this->listingRules());

        DB::transaction(function () use ($farmer, $listing, $validated): void {
            $harvestListing = $farmer->harvestListings()->whereKey($listing)->lockForUpdate()->firstOrFail();

            abort_unless($this->hasUnreservedStock($harvestListing), 422, 'Listing tidak dapat diedit karena sebagian stok sudah dipesan.');

            $harvestListing->update([
                ...$validated,
                ...$this->splitPricing((float) $validated['farmer_price_per_kg']),
                'remaining_stock_kg' => $validated['total_quantity_kg'],
            ]);
        });

        return redirect()->route('farmer.dashboard')->with('success', 'Jadwal panen berhasil diperbarui.');
    }

    public function destroy(Request $request, string $listing): RedirectResponse
    {
        $farmer = $this->farmerProfile($request);

        DB::transaction(function () use ($farmer, $listing): void {
            $harvestListing = $farmer->harvestListings()->whereKey($listing)->lockForUpdate()->firstOrFail();

            abort_unless($this->hasUnreservedStock($harvestListing), 422, 'Listing tidak dapat dibatalkan karena sebagian stok sudah dipesan.');

            $harvestListing->update(['status' => 'CANCELLED']);
        });

        return redirect()->route('farmer.dashboard')->with('success', 'Listing panen berhasil dibatalkan.');
    }

    private function farmerProfile(Request $request): FarmerProfile
    {
        return FarmerProfile::query()->where('user_id', $request->user()->getKey())->firstOrFail();
    }

    /** @return array<string, array<int, mixed>> */
    private function listingRules(): array
    {
        return [
            'gapoktan_hub_id' => ['required', 'uuid', Rule::exists('gapoktan_hubs', 'id')->where('is_verified', true)],
            'commodity_name' => ['required', 'string', 'max:255'],
            'estimated_harvest_date' => ['required', 'date', 'after_or_equal:today'],
            'total_quantity_kg' => ['required', 'numeric', 'gt:0', 'max:99999999.99'],
            'farmer_price_per_kg' => ['required', 'numeric', 'gt:0', 'max:9999999999.99'],
        ];
    }

    /** @return array{hub_fee_per_kg: string, platform_fee_per_kg: string, b2b_price_per_kg: string} */
    private function splitPricing(float $farmerPrice): array
    {
        $hubFee = round($farmerPrice * 0.10, 2);
        $platformFee = round($farmerPrice * 0.05, 2);

        return [
            'hub_fee_per_kg' => number_format($hubFee, 2, '.', ''),
            'platform_fee_per_kg' => number_format($platformFee, 2, '.', ''),
            'b2b_price_per_kg' => number_format($farmerPrice + $hubFee + $platformFee, 2, '.', ''),
        ];
    }

    private function hasUnreservedStock(HarvestListing $listing): bool
    {
        return number_format((float) $listing->remaining_stock_kg, 2, '.', '')
            === number_format((float) $listing->total_quantity_kg, 2, '.', '');
    }
}
