<?php

namespace App\Http\Controllers;

use App\Models\Dispute;
use App\Models\GapoktanHub;
use App\Models\PreOrder;
use App\Services\XenditService;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\ValidationException;
use RuntimeException;

class DisputeController extends Controller
{
    public function store(Request $request, PreOrder $order): RedirectResponse
    {
        $validated = $request->validate([
            'reason_category' => ['required', 'in:QUALITY_MISMATCH,QUANTITY_SHORTAGE,DAMAGED_GOODS,LATE_DELIVERY'],
            'description' => ['required', 'string', 'max:5000'],
            'evidence_photo' => ['required', 'image', 'mimes:jpg,jpeg,png,webp', 'max:5120'],
        ]);

        abort_unless(
            $order->buyerProfile()->where('user_id', $request->user()->getKey())->exists(),
            404,
        );

        DB::transaction(function () use ($request, $order, $validated): void {
            $lockedOrder = PreOrder::query()
                ->whereKey($order->getKey())
                ->lockForUpdate()
                ->firstOrFail();

            abort_unless(
                $lockedOrder->buyerProfile()->where('user_id', $request->user()->getKey())->exists(),
                404,
            );

            if (
                $lockedOrder->status !== 'DELIVERED'
                || $lockedOrder->delivered_at === null
                || $lockedOrder->delivered_at->lt(now()->subHours(12))
                || $lockedOrder->delivered_at->gt(now())
            ) {
                abort(409, 'Jendela pengajuan sengketa 12 jam telah berakhir atau pesanan tidak dapat disengketakan.');
            }

            if ($lockedOrder->dispute()->exists()) {
                abort(409, 'Pesanan sudah memiliki pengajuan sengketa.');
            }

            $photoPath = Storage::disk('public')->putFile(
                'dispute-evidence',
                $request->file('evidence_photo'),
            );

            if (! is_string($photoPath) || $photoPath === '') {
                throw new RuntimeException('Gagal menyimpan foto bukti sengketa ke storage public.');
            }

            $lockedOrder->dispute()->create([
                'buyer_user_id' => $request->user()->getKey(),
                'reason_category' => $validated['reason_category'],
                'description' => $validated['description'],
                'evidence_photo_url' => Storage::disk('public')->url($photoPath),
                'status' => 'PENDING_REVIEW',
            ]);

            $lockedOrder->update(['status' => 'DISPUTED']);
        });

        return back()->with(
            'success',
            'Komplain berhasil dikirim dan sedang menunggu keputusan mediasi admin.',
        );
    }

    public function resolve(Request $request, Dispute $dispute, XenditService $xenditService): RedirectResponse
    {
        $validated = $request->validate([
            'decision' => ['required', 'in:RESOLVED_REFUND,RESOLVED_REJECTED'],
            'refund_amount_buyer' => [
                'exclude_unless:decision,RESOLVED_REFUND',
                'required',
                'numeric',
                'decimal:0,2',
                'gt:0',
            ],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $dispute = DB::transaction(function () use ($dispute, $validated, $xenditService): Dispute {
            $lockedDispute = Dispute::query()
                ->whereKey($dispute->getKey())
                ->lockForUpdate()
                ->firstOrFail();
            $order = PreOrder::query()
                ->whereKey($lockedDispute->pre_order_id)
                ->lockForUpdate()
                ->firstOrFail();

            if ($lockedDispute->status !== 'PENDING_REVIEW') {
                $sameDecision = $lockedDispute->status === $validated['decision'];
                $sameRefundAmount = $validated['decision'] !== 'RESOLVED_REFUND'
                    || (float) $lockedDispute->refund_amount_buyer === (float) $validated['refund_amount_buyer'];

                abort_unless($sameDecision && $sameRefundAmount, 409, 'Sengketa sudah diselesaikan dengan keputusan berbeda.');

                return $lockedDispute->load('preOrder.harvestListing.gapoktanHub');
            }

            abort_unless($order->status === 'DISPUTED', 409, 'Pesanan tidak lagi berstatus DISPUTED.');

            $ledgers = $order->escrowAndPayoutLedgers()
                ->whereIn('recipient_type', ['FARMER', 'GAPOKTAN'])
                ->orderBy('recipient_type')
                ->lockForUpdate()
                ->get();

            abort_unless($ledgers->count() === 2, 409, 'Alokasi escrow Petani dan Hub tidak lengkap.');

            foreach ($ledgers as $ledger) {
                abort_unless(
                    in_array($ledger->payout_status, ['HELD_IN_ESCROW', 'FAILED'], true)
                        && $ledger->xendit_disbursement_id === null,
                    409,
                    'Escrow sudah dalam proses pencairan atau telah dicairkan.',
                );
            }

            $refundReference = null;

            if ($validated['decision'] === 'RESOLVED_REFUND') {
                abort_unless(
                    is_string($order->xendit_invoice_id) && $order->xendit_invoice_id !== '',
                    409,
                    'ID invoice Xendit tidak tersedia untuk refund ke metode pembayaran asal.',
                );

                $farmerLedger = $ledgers->firstWhere('recipient_type', 'FARMER');
                $hubLedger = $ledgers->firstWhere('recipient_type', 'GAPOKTAN');
                $farmerAmountCents = (int) round((float) $farmerLedger->amount * 100);
                $hubAmountCents = (int) round((float) $hubLedger->amount * 100);
                $availableAmountCents = $farmerAmountCents + $hubAmountCents;
                $refundAmountCents = (int) round((float) $validated['refund_amount_buyer'] * 100);

                if ($refundAmountCents > $availableAmountCents) {
                    throw ValidationException::withMessages([
                        'refund_amount_buyer' => 'Nominal refund tidak boleh melebihi total escrow Petani dan Hub.',
                    ]);
                }

                $refundReference = $xenditService->createRefund(
                    $order,
                    number_format($refundAmountCents / 100, 2, '.', ''),
                    $lockedDispute->getKey(),
                );

                $farmerRefundCents = (int) round(
                    $refundAmountCents * ($farmerAmountCents / $availableAmountCents),
                );
                $hubRefundCents = $refundAmountCents - $farmerRefundCents;

                $farmerLedger->update([
                    'amount' => number_format(($farmerAmountCents - $farmerRefundCents) / 100, 2, '.', ''),
                ]);
                $hubLedger->update([
                    'amount' => number_format(($hubAmountCents - $hubRefundCents) / 100, 2, '.', ''),
                ]);
            }

            $lockedDispute->update([
                'status' => $validated['decision'],
                'refund_amount_buyer' => $validated['decision'] === 'RESOLVED_REFUND'
                    ? number_format((float) $validated['refund_amount_buyer'], 2, '.', '')
                    : '0.00',
                'admin_notes' => $validated['admin_notes'] ?? null,
                'resolved_at' => now(),
                'xendit_refund_id' => $refundReference,
                'xendit_refund_status' => $refundReference === null
                    ? null
                    : (str_starts_with($refundReference, 'manual-refund-') ? 'MANUAL_REQUIRED' : 'PENDING'),
            ]);
            $order->update([
                'status' => 'COMPLETED',
                'completed_at' => now(),
            ]);

            $hub = $order->harvestListing()->firstOrFail()->gapoktanHub()->firstOrFail();
            $this->recalculateHubDisputeRate($hub);

            return $lockedDispute->load('preOrder.harvestListing.gapoktanHub');
        });

        if ($dispute->status === 'RESOLVED_REJECTED') {
            $xenditService->disburseToFarmerAndHub($dispute->preOrder);
        }

        return back()->with(
            'success',
            $dispute->status === 'RESOLVED_REFUND'
                ? (str_starts_with((string) $dispute->xendit_refund_id, 'manual-refund-')
                    ? 'Refund tercatat untuk penyelesaian manual/sandbox karena kanal pembayaran ini tidak mendukung refund otomatis. Dana tidak dicairkan sampai refund diselesaikan.'
                    : 'Permintaan refund berhasil diajukan ke Xendit. Sisa escrow akan dicairkan setelah refund berhasil.')
                : 'Komplain berhasil ditolak. Pesanan diselesaikan dan pencairan dana Petani serta Hub telah diproses.',
        );
    }

    private function recalculateHubDisputeRate(GapoktanHub $hub): void
    {
        $deliveredOrders = PreOrder::query()
            ->whereNotNull('delivered_at')
            ->whereHas('harvestListing', fn ($query) => $query->where('gapoktan_hub_id', $hub->getKey()))
            ->count();

        $refundedDisputes = Dispute::query()
            ->where('status', 'RESOLVED_REFUND')
            ->whereHas('preOrder.harvestListing', fn ($query) => $query->where('gapoktan_hub_id', $hub->getKey()))
            ->count();

        $disputeRate = $deliveredOrders === 0
            ? 0
            : round(($refundedDisputes / $deliveredOrders) * 100, 2);

        $attributes = ['dispute_rate' => number_format($disputeRate, 2, '.', '')];

        if ($disputeRate > 5.00) {
            $attributes['is_verified'] = false;
        }

        $hub->update($attributes);
    }
}
