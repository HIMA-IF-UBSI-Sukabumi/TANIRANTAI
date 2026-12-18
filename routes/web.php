<?php

use App\Http\Controllers\Admin\AdminHubController;
use App\Http\Controllers\Admin\AdminPortalController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Buyer\BuyerPortalController;
use App\Http\Controllers\Buyer\OrderConfirmationController;
use App\Http\Controllers\Buyer\PreOrderController;
use App\Http\Controllers\DisputeController;
use App\Http\Controllers\Farmer\FarmerPortalController;
use App\Http\Controllers\Gapoktan\DeliveryProofController;
use App\Http\Controllers\Gapoktan\GapoktanPortalController;
use App\Http\Controllers\Gapoktan\HubQcController;
use App\Http\Controllers\ProfileController;
use App\Models\HarvestListing;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    $listings = HarvestListing::query()
        ->with('gapoktanHub')
        ->where('status', 'ACTIVE')
        ->where('remaining_stock_kg', '>', 0)
        ->orderBy('estimated_harvest_date')
        ->limit(3)
        ->get()
        ->map(fn (HarvestListing $listing) => [
            'id' => $listing->id,
            'commodity' => $listing->commodity_name,
            'hub' => $listing->gapoktanHub?->hub_name ?? 'Gapoktan Hub',
            'harvestDate' => $listing->estimated_harvest_date->format('Y-m-d'),
            'totalKg' => (float) $listing->total_quantity_kg,
            'remainingKg' => (float) $listing->remaining_stock_kg,
            'b2bPricePerKg' => (float) $listing->b2b_price_per_kg,
        ])
        ->values();

    return Inertia::render('Welcome', [
        'listings' => $listings,
    ]);
})->name('home');

Route::middleware('guest')->group(function () {
    Route::get('/login', [LoginController::class, 'create'])->name('login');
    Route::post('/login', [LoginController::class, 'store']);
    Route::get('/register', [RegisterController::class, 'create'])->name('register');
    Route::post('/register', [RegisterController::class, 'store']);
});

Route::post('/logout', [LoginController::class, 'destroy'])
    ->middleware('auth')
    ->name('logout');

// Admin Routes
Route::middleware(['auth', 'role:admin'])->prefix('admin')->name('admin.')->group(function () {
    Route::get('/disputes', [AdminPortalController::class, 'disputes'])->name('disputes');
    Route::post('/disputes/{dispute}/resolve', [DisputeController::class, 'resolve'])->name('disputes.resolve');
    Route::get('/hubs', [AdminHubController::class, 'index'])->name('hubs.index');
    Route::patch('/hubs/{hub}/verify', [AdminHubController::class, 'verify'])->name('hubs.verify');
    Route::get('/hub-verification', [AdminHubController::class, 'index'])->name('hub-verification');
    Route::post('/hubs/{hub}/toggle-verification', [AdminHubController::class, 'verify'])->name('hubs.toggle-verification');
    Route::get('/escrow-ledger', [AdminHubController::class, 'ledger'])->name('escrow-ledger');
});

// Buyer Routes
Route::middleware(['auth', 'role:buyer'])->prefix('buyer')->name('buyer.')->group(function () {
    Route::get('/catalog', [PreOrderController::class, 'catalog'])->name('catalog');
    Route::post('/pre-orders', [PreOrderController::class, 'store'])->name('pre-orders.store');
    Route::post('/orders/{order}/cancel', [PreOrderController::class, 'cancel'])->name('orders.cancel');
    Route::post('/orders/{order}/confirm', [OrderConfirmationController::class, 'confirm'])->name('orders.confirm');
    Route::post('/orders/{order}/dispute', [DisputeController::class, 'store'])->name('orders.dispute');
    Route::get('/orders', [BuyerPortalController::class, 'orders'])->name('orders');
    Route::get('/orders/{order}', [BuyerPortalController::class, 'orderDetail'])->name('orders.show');
    Route::get('/history', [BuyerPortalController::class, 'history'])->name('history');
    Route::get('/profile', [BuyerPortalController::class, 'profile'])->name('profile');
    Route::put('/profile', [BuyerPortalController::class, 'updateProfile'])->name('profile.update');
});

// Farmer Routes
Route::middleware(['auth', 'role:farmer'])->prefix('farmer')->name('farmer.')->group(function () {
    Route::get('/dashboard', [FarmerPortalController::class, 'dashboard'])->name('dashboard');
    Route::get('/payouts', [FarmerPortalController::class, 'payouts'])->name('payouts');
    Route::get('/listings/create', [FarmerPortalController::class, 'createListing'])->name('listings.create');
    Route::post('/listings', [FarmerPortalController::class, 'storeListing'])->name('listings.store');
    Route::put('/listings/{listing}', [FarmerPortalController::class, 'updateListing'])->name('listings.update');
    Route::post('/listings/{listing}/cancel', [FarmerPortalController::class, 'cancelListing'])->name('listings.cancel');
    Route::get('/orders', [FarmerPortalController::class, 'incomingOrders'])->name('orders');
    Route::post('/orders/{order}/mark-harvested', [FarmerPortalController::class, 'markHarvested'])->name('orders.mark-harvested');
    Route::get('/payout-account', [FarmerPortalController::class, 'payoutAccount'])->name('payout-account');
    Route::put('/payout-account', [FarmerPortalController::class, 'updatePayoutAccount'])->name('payout-account.update');
    Route::put('/account', [FarmerPortalController::class, 'updatePayoutAccount'])->name('account.update');
});

// Gapoktan Hub Routes
Route::middleware(['auth', 'role:gapoktan_admin'])->prefix('gapoktan')->name('gapoktan.')->group(function () {
    Route::get('/profile', [ProfileController::class, 'showGapoktan'])->name('profile');
    Route::put('/profile', [ProfileController::class, 'updateGapoktan'])->name('profile.update');

    Route::middleware('gapoktan.verified')->group(function (): void {
        Route::get('/stock-incoming', [GapoktanPortalController::class, 'stockIncoming'])->name('stock-incoming');
        Route::get('/qc-inspection', [GapoktanPortalController::class, 'qcInspection'])->name('qc-inspection');
        Route::get('/deliveries', [GapoktanPortalController::class, 'deliveries'])->name('deliveries');
        Route::get('/deliveries/{order}', [GapoktanPortalController::class, 'deliveryDetail'])->name('deliveries.show');
        Route::get('/commission-report', [GapoktanPortalController::class, 'commissionReport'])->name('commission-report');
        Route::post('/orders/{order}/qc', [HubQcController::class, 'qc'])->name('orders.qc');
        Route::post('/orders/{order}/in-transit', [DeliveryProofController::class, 'inTransit'])->name('orders.in-transit');
        Route::post('/orders/{order}/deliver', [DeliveryProofController::class, 'deliver'])->name('orders.deliver');
    });
});
