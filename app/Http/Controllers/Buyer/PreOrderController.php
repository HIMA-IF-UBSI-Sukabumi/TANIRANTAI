<?php

namespace App\Http\Controllers\Buyer;

use App\Http\Controllers\Controller;
use App\Models\BuyerProfile;
use App\Models\HarvestListing;
use App\Models\PreOrder;
use App\Services\XenditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response as InertiaResponse;
use Symfony\Component\HttpFoundation\Response;

class PreOrderController extends Controller
{
    public function catalog(Request $request): InertiaResponse
    {
        $query = HarvestListing::query()
            ->with(['farmerProfile.user', 'gapoktanHub'])
            ->where('status', 'ACTIVE')
            ->whereDate('estimated_harvest_date', '>=', today())
            ->where('remaining_stock_kg', '>', 0);

        $commodity = $request->string('commodity')->trim()->toString();
        $search = $request->string('q')->trim()->toString();

        if ($commodity !== '') {
            $query->where('commodity_name', 'like', '%'.$commodity.'%');
        }

        if ($search !== '') {
            $query->where(function ($searchQuery) use ($search): void {
                $searchQuery->where('commodity_name', 'like', '%'.$search.'%')
                    ->orWhereHas('farmerProfile.user', function ($farmerQuery) use ($search): void {
                        $farmerQuery->where('name', 'like', '%'.$search.'%');
                    })
                    ->orWhereHas('gapoktanHub', function ($hubQuery) use ($search): void {
                        $hubQuery->where('hub_name', 'like', '%'.$search.'%');
                    });
            });
        }

        return Inertia::render('Buyer/Catalog', [
            'listings' => $query->latest()->paginate(12)->withQueryString(),
            'filters' => ['commodity' => $commodity, 'q' => $search],
        ]);
    }

    public function store(Request $request, XenditService $xenditService): Response
    {
        $validated = $request->validate([
            'harvest_listing_id' => ['required', 'uuid', 'exists:harvest_listings,id'],
            'quantity_kg' => ['required', 'numeric', 'decimal:0,2', 'gt:0', 'max:99999999.99'],
        ]);

        $buyer = BuyerProfile::query()->where('user_id', $request->user()->getKey())->first();

        if (! $buyer) {
            return redirect()
                ->route('buyer.profile')
                ->with('warning', 'Lengkapi profil bisnis Anda terlebih dahulu sebelum membuat pesanan.');
        }

        $order = DB::transaction(function () use ($buyer, $validated, $request, $xenditService): PreOrder {
            $listing = HarvestListing::query()
                ->where('id', $validated['harvest_listing_id'])
                ->lockForUpdate()
                ->firstOrFail();

            $quantity = round((float) $validated['quantity_kg'], 2);
            $remainingStock = round((float) $listing->remaining_stock_kg, 2);

            if (
                $listing->status !== 'ACTIVE'
                || $listing->estimated_harvest_date->lt(today())
                || $quantity > $remainingStock
            ) {
                throw ValidationException::withMessages([
                    'quantity_kg' => $listing->estimated_harvest_date->lt(today())
                        ? 'Jadwal panen ini sudah lewat dan tidak dapat dipesan.'
                        : 'Stok panen tidak mencukupi untuk jumlah yang diminta.',
                ]);
            }

            $totalFarmerAmount = round($quantity * (float) $listing->farmer_price_per_kg, 2);
            $totalHubFee = round($quantity * (float) $listing->hub_fee_per_kg, 2);
            $totalPlatformFee = round($quantity * (float) $listing->platform_fee_per_kg, 2);
            $grandTotal = $totalFarmerAmount + $totalHubFee + $totalPlatformFee;
            $orderCode = 'TR-'.Str::upper(Str::random(12));

            $order = PreOrder::query()->create([
                'order_code' => $orderCode,
                'harvest_listing_id' => $listing->id,
                'buyer_profile_id' => $buyer->id,
                'quantity_kg' => number_format($quantity, 2, '.', ''),
                'total_farmer_amount' => number_format($totalFarmerAmount, 2, '.', ''),
                'total_hub_fee' => number_format($totalHubFee, 2, '.', ''),
                'total_platform_fee' => number_format($totalPlatformFee, 2, '.', ''),
                'grand_total' => number_format($grandTotal, 2, '.', ''),
                'status' => 'PENDING_PAYMENT',
            ]);

            $listing->remaining_stock_kg = number_format($remainingStock - $quantity, 2, '.', '');

            if ((float) $listing->remaining_stock_kg === 0.0) {
                $listing->status = 'FULLY_BOOKED';
            }

            $listing->save();

            $invoice = $xenditService->createInvoice(
                $orderCode,
                (int) round($grandTotal),
                $request->user()->email,
                'Pre-order '.$listing->commodity_name.' - '.$quantity.' kg',
                route('buyer.orders.show', ['order' => $order->getKey()]),
            );

            $order->update([
                'xendit_invoice_id' => $invoice['invoice_id'],
                'xendit_payment_url' => $invoice['invoice_url'],
            ]);

            return $order;
        });

        return back()
            ->with('success', 'Pre-order berhasil dibuat. Pembayaran Xendit dibuka di tab baru.')
            ->with('payment_url', $order->xendit_payment_url);
    }

    public function cancel(Request $request, PreOrder $order): RedirectResponse
    {
        DB::transaction(function () use ($request, $order): void {
            $lockedOrder = PreOrder::query()
                ->whereKey($order->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $lockedOrder->buyerProfile()->where('user_id', $request->user()->getKey())->exists(),
                404,
            );

            if ($lockedOrder->status !== 'PENDING_PAYMENT') {
                throw ValidationException::withMessages([
                    'order' => 'Pesanan yang sudah dibayar dilindungi escrow dan hanya dapat ditangani melalui proses sengketa.',
                ]);
            }

            $listing = HarvestListing::query()
                ->whereKey($lockedOrder->harvest_listing_id)
                ->lockForUpdate()
                ->firstOrFail();

            $restoredStock = round((float) $listing->remaining_stock_kg + (float) $lockedOrder->quantity_kg, 2);
            $listing->remaining_stock_kg = number_format($restoredStock, 2, '.', '');

            if ($listing->status === 'FULLY_BOOKED' && $restoredStock > 0) {
                $listing->status = 'ACTIVE';
            }

            $listing->save();
            $lockedOrder->update(['status' => 'CANCELLED']);
        });

        return back()->with('success', 'Pre-order yang belum dibayar berhasil dibatalkan. Kuota panen telah dikembalikan.');
    }
}
