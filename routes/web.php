<?php

use App\Http\Controllers\Admin\AdminHubController;
use App\Http\Controllers\Auth\LoginController;
use App\Http\Controllers\Auth\RegisterController;
use App\Http\Controllers\Buyer\OrderConfirmationController;
use App\Http\Controllers\Buyer\PreOrderController;
use App\Http\Controllers\DisputeController;
use App\Http\Controllers\Farmer\HarvestListingController;
use App\Http\Controllers\Farmer\FarmerPortalController;
use App\Http\Controllers\Gapoktan\DeliveryProofController;
use App\Http\Controllers\Gapoktan\HubQcController;
use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return Inertia::render('Welcome');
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
    Route::get('/disputes', fn () => Inertia::render('Admin/DisputeResolution'))->name('disputes');
    Route::post('/disputes/{dispute}/resolve', [DisputeController::class, 'resolve'])->name('disputes.resolve');
    Route::get('/hubs', [AdminHubController::class, 'index'])->name('hubs.index');
    Route::patch('/hubs/{hub}/verify', [AdminHubController::class, 'verify'])->name('hubs.verify');
    Route::get('/hub-verification', [AdminHubController::class, 'index'])->name('hub-verification');
    Route::get('/escrow-ledger', [AdminHubController::class, 'ledger'])->name('escrow-ledger');
});

// Buyer Routes
Route::middleware(['auth', 'role:buyer'])->prefix('buyer')->name('buyer.')->group(function () {
    Route::get('/catalog', [PreOrderController::class, 'catalog'])->name('catalog');
    Route::post('/pre-orders', [PreOrderController::class, 'store'])->name('pre-orders.store');
    Route::post('/orders/{order}/confirm', [OrderConfirmationController::class, 'confirm'])->name('orders.confirm');
    Route::post('/orders/{order}/dispute', [DisputeController::class, 'store'])->name('orders.dispute');
    Route::get('/orders', fn () => Inertia::render('Buyer/MyOrders'))->name('orders');
    Route::get('/orders/{id}', fn (string $id) => Inertia::render('Buyer/OrderDetail', ['orderId' => $id]))->name('orders.show');
    Route::get('/history', fn () => Inertia::render('Buyer/OrderHistory'))->name('history');
    Route::get('/profile', [ProfileController::class, 'showBuyer'])->name('profile');
    Route::put('/profile', [ProfileController::class, 'updateBuyer'])->name('profile.update');
});

// Farmer Routes
Route::middleware(['auth', 'role:farmer'])->prefix('farmer')->name('farmer.')->group(function () {
    Route::get('/dashboard', [FarmerPortalController::class, 'dashboard'])->name('dashboard');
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
    Route::get('/stock-incoming', fn () => Inertia::render('Gapoktan/StockIncoming'))->name('stock-incoming');
    Route::get('/qc-inspection', fn () => Inertia::render('Gapoktan/QcInspection'))->name('qc-inspection');
    Route::get('/deliveries', fn () => Inertia::render('Gapoktan/DeliveryManagement'))->name('deliveries');
    Route::get('/deliveries/{id}', fn (string $id) => Inertia::render('Gapoktan/DeliveryDetail', ['orderId' => $id]))->name('deliveries.show');
    Route::get('/commission-report', fn () => Inertia::render('Gapoktan/CommissionReport'))->name('commission-report');
    Route::post('/orders/{order}/qc', [HubQcController::class, 'qc'])->name('orders.qc');
    Route::post('/orders/{order}/in-transit', [DeliveryProofController::class, 'inTransit'])->name('orders.in-transit');
    Route::post('/orders/{order}/deliver', [DeliveryProofController::class, 'deliver'])->name('orders.deliver');
    Route::put('/profile', [ProfileController::class, 'updateGapoktan'])->name('profile.update');
});
