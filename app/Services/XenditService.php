<?php

namespace App\Services;

use App\Models\EscrowAndPayoutLedger;
use App\Models\PreOrder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;
use Illuminate\Support\Facades\Log;
use RuntimeException;
use Throwable;

class XenditService
{
    /** @return array{invoice_id: string, invoice_url: string} */
    public function createInvoice(string $externalId, int $amount, string $payerEmail, string $description, string $successRedirectUrl): array
    {
        $apiKey = config('services.xendit.secret_key');

        if (! is_string($apiKey) || $apiKey === '') {
            throw new RuntimeException('Xendit secret key is not configured.');
        }

        $response = Http::withBasicAuth($apiKey, '')
            ->acceptJson()
            ->post('https://api.xendit.co/v2/invoices', [
                'external_id' => $externalId,
                'amount' => $amount,
                'payer_email' => $payerEmail,
                'description' => $description,
                'payment_methods' => ['QRIS', 'DANA', 'GOPAY', 'SHOPEEPAY', 'CARDS'],
                'success_redirect_url' => $successRedirectUrl,
            ])
            ->throw()
            ->json();

        if (! is_array($response) || ! isset($response['id'], $response['invoice_url'])) {
            throw new RuntimeException('Xendit returned an incomplete invoice response.');
        }

        return [
            'invoice_id' => (string) $response['id'],
            'invoice_url' => (string) $response['invoice_url'],
        ];
    }

    public function disburseToFarmerAndHub(PreOrder $order): void
    {
        $apiKey = config('services.xendit.secret_key');

        if (! is_string($apiKey) || $apiKey === '') {
            throw new RuntimeException('Xendit secret key is not configured.');
        }

        $order->loadMissing([
            'harvestListing.farmerProfile',
            'harvestListing.gapoktanHub',
        ]);

        $ledgers = $order->escrowAndPayoutLedgers()
            ->whereIn('recipient_type', ['FARMER', 'GAPOKTAN'])
            ->orderBy('recipient_type')
            ->get();

        if ($ledgers->count() !== 2) {
            throw new RuntimeException("Order {$order->id} does not have both farmer and hub escrow allocations.");
        }

        foreach ($ledgers as $ledger) {
            $ledger = DB::transaction(function () use ($ledger): ?EscrowAndPayoutLedger {
                $lockedLedger = EscrowAndPayoutLedger::query()
                    ->whereKey($ledger->getKey())
                    ->lockForUpdate()
                    ->firstOrFail();

                if ($lockedLedger->payout_status === 'COMPLETED') {
                    return null;
                }

                if ((float) $lockedLedger->amount <= 0) {
                    $lockedLedger->update(['payout_status' => 'COMPLETED']);

                    return null;
                }

                if (
                    $lockedLedger->payout_status === 'PROCESSING'
                    && $lockedLedger->updated_at?->greaterThan(now()->subMinutes(10))
                ) {
                    return null;
                }

                $lockedLedger->update(['payout_status' => 'PROCESSING']);

                return $lockedLedger;
            });

            if ($ledger === null) {
                continue;
            }

            $recipient = match ($ledger->recipient_type) {
                'FARMER' => $order->harvestListing->farmerProfile,
                'GAPOKTAN' => $order->harvestListing->gapoktanHub,
            };

            try {
                $response = Http::withBasicAuth($apiKey, '')
                    ->withHeaders(['Idempotency-key' => $ledger->getKey()])
                    ->acceptJson()
                    ->connectTimeout(3)
                    ->timeout(10)
                    ->post('https://api.xendit.co/disbursements', [
                        'external_id' => $order->order_code.'-'.$ledger->recipient_type,
                        'amount' => (int) round((float) $ledger->amount),
                        'bank_code' => $recipient->bank_code,
                        'account_holder_name' => $recipient->bank_account_holder,
                        'account_number' => $recipient->bank_account_number,
                        'description' => 'Pencairan pesanan '.$order->order_code,
                    ])
                    ->throw()
                    ->json();

                if (! is_array($response) || ! isset($response['id'])) {
                    throw new RuntimeException('Xendit returned an incomplete disbursement response.');
                }

                $isCompleted = in_array($response['status'] ?? null, ['COMPLETED', 'SUCCEEDED'], true);

                if (($response['status'] ?? null) === 'FAILED') {
                    $ledger->update([
                        'xendit_disbursement_id' => (string) $response['id'],
                        'payout_status' => 'FAILED',
                    ]);

                    throw new RuntimeException('Xendit reported a failed disbursement.');
                }

                $ledger->update([
                    'xendit_disbursement_id' => (string) $response['id'],
                    'payout_status' => $isCompleted ? 'COMPLETED' : 'PROCESSING',
                    'disbursed_at' => $isCompleted ? now() : null,
                ]);
            } catch (Throwable $exception) {
                $ledger->update(['payout_status' => 'FAILED']);

                throw $exception;
            }
        }
    }

    public function createRefund(PreOrder $order, string $amount, string $idempotencyKey): string
    {
        $apiKey = config('services.xendit.secret_key');

        if (! is_string($apiKey) || $apiKey === '') {
            throw new RuntimeException('Xendit secret key is not configured.');
        }

        if (! is_string($order->xendit_invoice_id) || $order->xendit_invoice_id === '') {
            throw new RuntimeException("Order {$order->id} does not have a Xendit invoice ID for an original-payment refund.");
        }

        $response = Http::withBasicAuth($apiKey, '')
            ->withHeaders(['Idempotency-key' => $idempotencyKey])
            ->acceptJson()
            ->connectTimeout(3)
            ->timeout(10)
            ->post('https://api.xendit.co/refunds', [
                'invoice_id' => $order->xendit_invoice_id,
                'amount' => (int) round((float) $amount),
                'reason' => 'REQUESTED_BY_CUSTOMER',
            ]);

        $responseData = $response->json();

        if (
            $response->status() === 400
            && is_array($responseData)
            && ($responseData['error_code'] ?? null) === 'REFUND_NOT_SUPPORTED'
        ) {
            $manualRefundReference = 'manual-refund-'.$order->order_code;

            Log::warning('Xendit payment channel does not support automatic refunds.', [
                'order_code' => $order->order_code,
                'refund_reference' => $manualRefundReference,
                'error_code' => 'REFUND_NOT_SUPPORTED',
            ]);

            return $manualRefundReference;
        }

        $response->throw();

        if (! is_array($responseData) || ! isset($responseData['id'])) {
            throw new RuntimeException('Xendit returned an incomplete refund response.');
        }

        return (string) $responseData['id'];
    }
}
