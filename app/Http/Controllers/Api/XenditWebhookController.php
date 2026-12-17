<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Dispute;
use App\Models\EscrowAndPayoutLedger;
use App\Models\PreOrder;
use App\Models\User;
use App\Services\XenditService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class XenditWebhookController extends Controller
{
    public function __invoke(Request $request, XenditService $xenditService): JsonResponse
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

        $event = $request->input('event');
        $data = $request->input('data');

        if (
            in_array($event, ['refund.succeeded', 'refund.failed'], true)
            || (! is_string($event) && is_array($data) && isset($data['refund_id']))
        ) {
            return $this->handleRefundNotification($request, $xenditService);
        }

        if (
            (is_string($event) && str_starts_with($event, 'v3_payout.'))
            || (is_array($data) && isset($data['payout_id']))
            || $this->isLegacyPayoutNotification($request)
        ) {
            return $this->handlePayoutNotification($request);
        }

        if ($event === 'payment_session.completed') {
            return $this->handleModernPaymentNotification($request, 'COMPLETED', 'amount');
        }

        if ($event === 'payment.capture') {
            return $this->handleModernPaymentNotification($request, 'SUCCEEDED', 'request_amount');
        }

        if (in_array($event, [
            'payment_session.expired',
            'payment.authorization',
            'payment.failure',
            'payment_request.expiry',
        ], true)) {
            return response()->json(['message' => 'Payment event acknowledged.']);
        }

        if (is_string($request->input('external_id')) && is_string($request->input('status'))) {
            return $this->handleInvoiceNotification($request);
        }

        return response()->json(['message' => 'Event ignored.']);
    }

    private function handleInvoiceNotification(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'external_id' => ['required', 'string', 'max:255'],
            'status' => ['required', 'string', 'max:50'],
            'payment_id' => ['nullable', 'string', 'max:255'],
        ]);

        if (strtoupper($validated['status']) !== 'PAID') {
            return response()->json(['message' => 'Callback ignored.']);
        }

        $processed = $this->processPaidPayment(
            $validated['external_id'],
            $validated['payment_id'] ?? null,
        );

        return response()->json([
            'message' => $processed ? 'Payment processed.' : 'Payment already processed.',
        ]);
    }

    private function handleModernPaymentNotification(
        Request $request,
        string $expectedStatus,
        string $amountField,
    ): JsonResponse {
        $validated = $request->validate([
            'data' => ['required', 'array'],
            'data.reference_id' => ['required', 'string', 'max:255'],
            'data.payment_id' => ['required', 'string', 'max:255'],
            'data.status' => ['required', 'string', 'max:50'],
            'data.'.$amountField => ['required', 'numeric', 'gt:0'],
        ]);

        if (strtoupper($validated['data']['status']) !== $expectedStatus) {
            return response()->json(['message' => 'Payment event acknowledged.']);
        }

        $processed = $this->processPaidPayment(
            $validated['data']['reference_id'],
            $validated['data']['payment_id'],
            (string) $validated['data'][$amountField],
            $amountField,
        );

        return response()->json([
            'message' => $processed ? 'Payment processed.' : 'Payment already processed.',
        ]);
    }

    private function processPaidPayment(
        string $reference,
        ?string $paymentId,
        ?string $amount = null,
        string $amountField = 'amount',
    ): bool {
        return DB::transaction(function () use ($reference, $paymentId, $amount, $amountField): bool {
            $preOrder = PreOrder::query()
                ->where('order_code', $reference)
                ->lockForUpdate()
                ->firstOrFail();

            if ($preOrder->status !== 'PENDING_PAYMENT') {
                return false;
            }

            if (
                $amount !== null
                && (int) round((float) $amount * 100) !== (int) round((float) $preOrder->grand_total * 100)
            ) {
                throw ValidationException::withMessages([
                    'data.'.$amountField => 'Nominal pembayaran tidak sesuai dengan total pesanan.',
                ]);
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
                'xendit_payment_id' => $paymentId ?? $preOrder->xendit_payment_id,
            ]);

            return true;
        });
    }

    private function handlePayoutNotification(Request $request): JsonResponse
    {
        $data = $request->input('data');
        $payload = is_array($data) ? $data : $request->all();
        $payoutId = $payload['payout_id'] ?? $payload['disbursement_id'] ?? $payload['id'] ?? null;
        $status = $payload['status'] ?? $request->input('status');
        $reference = $payload['reference_id'] ?? $payload['external_id'] ?? $request->input('external_id');

        if (! is_string($payoutId) || ! is_string($status)) {
            throw ValidationException::withMessages([
                'data' => 'Webhook payout harus menyertakan payout ID dan status.',
            ]);
        }

        $mappedStatus = $this->mapPayoutStatus($status, $request->input('event'));

        if ($mappedStatus === null) {
            return response()->json(['message' => 'Payout status ignored.']);
        }

        $updated = DB::transaction(function () use ($payoutId, $reference, $mappedStatus, $request): bool {
            $ledger = EscrowAndPayoutLedger::query()
                ->where('xendit_disbursement_id', $payoutId)
                ->lockForUpdate()
                ->first();

            if ($ledger === null && is_string($reference)) {
                $ledger = $this->findLedgerByReference($reference);

                if ($ledger !== null) {
                    $ledger = EscrowAndPayoutLedger::query()
                        ->whereKey($ledger->getKey())
                        ->lockForUpdate()
                        ->first();
                }
            }

            abort_if($ledger === null, 404, 'Payout ledger not found.');

            if ($ledger->payout_status === 'COMPLETED') {
                if ($mappedStatus !== 'FAILED' || $request->input('event') !== 'v3_payout.reversed') {
                    return false;
                }
            } elseif (
                $ledger->payout_status === 'FAILED'
                && $mappedStatus === 'PROCESSING'
            ) {
                return false;
            }

            $ledger->update([
                'xendit_disbursement_id' => $ledger->xendit_disbursement_id ?? $payoutId,
                'payout_status' => $mappedStatus,
                'disbursed_at' => $mappedStatus === 'COMPLETED'
                    ? ($ledger->disbursed_at ?? now())
                    : null,
            ]);

            return true;
        });

        return response()->json([
            'message' => $updated ? 'Payout status updated.' : 'Payout notification already processed.',
        ]);
    }

    private function handleRefundNotification(Request $request, XenditService $xenditService): JsonResponse
    {
        $data = $request->input('data');
        $payload = is_array($data) ? $data : $request->all();
        $refundId = $payload['refund_id'] ?? $payload['id'] ?? null;
        $status = $payload['status'] ?? $this->statusFromRefundEvent($request->input('event'));

        if (! is_string($refundId) || ! is_string($status)) {
            throw ValidationException::withMessages([
                'data' => 'Webhook refund harus menyertakan refund ID dan status.',
            ]);
        }

        $refundStatus = match (strtoupper($status)) {
            'SUCCEEDED', 'SUCCESS', 'COMPLETED' => 'SUCCEEDED',
            'FAILED', 'FAILURE' => 'FAILED',
            'PENDING', 'PROCESSING' => 'PENDING',
            default => null,
        };

        if ($refundStatus === null) {
            return response()->json(['message' => 'Refund status ignored.']);
        }

        [$dispute, $updated] = DB::transaction(function () use ($refundId, $refundStatus): array {
            $dispute = Dispute::query()
                ->where('xendit_refund_id', $refundId)
                ->lockForUpdate()
                ->first();

            abort_if($dispute === null, 404, 'Refund dispute not found.');

            if ($dispute->xendit_refund_status === 'SUCCEEDED') {
                return [null, false];
            }

            if ($dispute->xendit_refund_status === 'FAILED' && $refundStatus === 'FAILED') {
                return [null, false];
            }

            $dispute->update(['xendit_refund_status' => $refundStatus]);

            return [
                $refundStatus === 'SUCCEEDED' ? $dispute->load('preOrder') : null,
                true,
            ];
        });

        if ($updated && $refundStatus === 'SUCCEEDED' && $dispute !== null && $dispute->status === 'RESOLVED_REFUND') {
            $xenditService->disburseToFarmerAndHub($dispute->preOrder);
        }

        return response()->json([
            'message' => $updated
                ? 'Refund status updated.'
                : 'Refund notification acknowledged.',
        ]);
    }

    private function isLegacyPayoutNotification(Request $request): bool
    {
        return is_string($request->input('id'))
            && is_string($request->input('status'))
            && in_array(strtoupper($request->input('status')), [
                'ACCEPTED',
                'PENDING',
                'PROCESSING',
                'REQUESTED',
                'SUCCEEDED',
                'COMPLETED',
                'FAILED',
                'REVERSED',
                'REJECTED',
                'CANCELLED',
                'COMPLIANCE_REJECTED',
                'PENDING_COMPLIANCE_ASSESSMENT',
            ], true)
            && is_string($request->input('external_id'));
    }

    private function mapPayoutStatus(string $status, mixed $event): ?string
    {
        if (is_string($event) && str_starts_with($event, 'v3_payout.')) {
            $eventStatus = match ($event) {
                'v3_payout.succeeded' => 'SUCCEEDED',
                'v3_payout.failed', 'v3_payout.rejected', 'v3_payout.reversed' => 'FAILED',
                'v3_payout.pending_compliance' => 'PROCESSING',
                default => null,
            };

            return $eventStatus === null ? null : $this->normalizePayoutStatus($eventStatus);
        }

        return $this->normalizePayoutStatus($status);
    }

    private function normalizePayoutStatus(string $status): ?string
    {
        return match (strtoupper($status)) {
            'SUCCEEDED', 'COMPLETED' => 'COMPLETED',
            'FAILED', 'REVERSED', 'REJECTED', 'CANCELLED', 'COMPLIANCE_REJECTED' => 'FAILED',
            'ACCEPTED', 'PENDING', 'PROCESSING', 'REQUESTED', 'PENDING_COMPLIANCE_ASSESSMENT' => 'PROCESSING',
            default => null,
        };
    }

    private function statusFromRefundEvent(mixed $event): ?string
    {
        return match ($event) {
            'refund.succeeded' => 'SUCCEEDED',
            'refund.failed' => 'FAILED',
            default => null,
        };
    }

    private function findLedgerByReference(string $reference): ?EscrowAndPayoutLedger
    {
        if (Str::isUuid($reference)) {
            return EscrowAndPayoutLedger::query()->whereKey($reference)->first();
        }

        foreach (['FARMER', 'GAPOKTAN'] as $recipientType) {
            $suffix = '-'.$recipientType;

            if (str_ends_with($reference, $suffix)) {
                return EscrowAndPayoutLedger::query()
                    ->where('recipient_type', $recipientType)
                    ->whereHas('preOrder', fn ($query) => $query->where('order_code', substr($reference, 0, -strlen($suffix))))
                    ->first();
            }
        }

        return null;
    }
}
