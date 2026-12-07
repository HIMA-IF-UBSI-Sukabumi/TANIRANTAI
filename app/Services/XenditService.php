<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;
use RuntimeException;

class XenditService
{
    /** @return array{invoice_id: string, invoice_url: string} */
    public function createInvoice(string $externalId, int $amount, string $payerEmail, string $description): array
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
}
